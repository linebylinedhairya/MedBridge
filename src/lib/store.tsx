import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  Appointment, ApptStatus, AssistRequest, AssistStatus, AuditLog, DoctorApplication, Donor, Notice,
  Provider, Role, Task, TaskStatus, User, VerifStatus,
} from './types'
import {
  seedAppointments, seedApplications, seedAssist, seedAudit, seedDonors, seedProviders, seedTasks, seedUsers,
} from './data'

/**
 * DEMO DATA LAYER. State lives in localStorage so every role sees the same workflow state.
 * To move to Firebase, replace the actions below with Firestore reads/writes and Cloud Functions
 * (see README). UI components only talk to useStore(), so they will not need to change.
 */
interface DB {
  users: User[]
  providers: Provider[]
  donors: Donor[]
  appointments: Appointment[]
  assists: AssistRequest[]
  tasks: Task[]
  applications: DoctorApplication[]
  audit: AuditLog[]
  notices: Notice[]
  sessionId: string | null
}

const KEY = 'carebridge-demo-v1'
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`
const nowIso = () => new Date().toISOString()

const initial = (): DB => ({
  users: seedUsers, providers: seedProviders, donors: seedDonors, appointments: seedAppointments,
  assists: seedAssist, tasks: seedTasks, applications: seedApplications, audit: seedAudit, notices: [], sessionId: null,
})

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch { /* ignore */ }
  return initial()
}

export interface Toast { id: string; kind: 'success' | 'error' | 'info'; text: string }

interface Store extends DB {
  me: User | null
  myApplication: DoctorApplication | null
  toasts: Toast[]
  toast: (kind: Toast['kind'], text: string) => void
  dismissToast: (id: string) => void
  login: (email: string, password: string, portal: 'general' | 'admin') => string | null
  register: (v: { name: string; email: string; password: string; role: Exclude<Role, 'admin'>; area: string; specialty?: string; regNo?: string; experience?: number }) => string | null
  logout: () => void
  resetDemo: () => void
  bookAppointment: (v: Pick<Appointment, 'providerId' | 'mode' | 'date' | 'slot' | 'reason'>) => string | null
  setAppointmentStatus: (id: string, status: ApptStatus, patch?: { date?: string; slot?: string }) => void
  createAssist: (v: Omit<AssistRequest, 'id' | 'patientId' | 'patientName' | 'status' | 'createdAt' | 'matches'>) => AssistRequest
  setAssistStatus: (id: string, status: AssistStatus) => void
  createTask: (v: Pick<Task, 'category' | 'area' | 'details'>) => void
  taskAction: (id: string, action: 'accept' | 'start' | 'complete' | 'cancel' | 'update', note?: string) => string | null
  resubmitApplication: (note: string) => void
  reviewApplication: (id: string, status: VerifStatus, note: string) => void
  setProviderSuspended: (id: string, suspended: boolean) => void
  markNoticesRead: () => void
  matchDonors: (group: string, area: string) => Donor[]
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ }
  }, [db])

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = uid('toast')
    setToasts((t) => [...t, { id, kind, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])

  const me = db.users.find((u) => u.id === db.sessionId) ?? null
  const myApplication = me ? db.applications.find((a) => a.userId === me.id) ?? null : null

  const matchDonors = useCallback((group: string, area: string) => {
    return db.donors
      .filter((d) => d.group === group && d.available && d.consent)
      .sort((a, b) => Number(b.area === area) - Number(a.area === area))
  }, [db.donors])

  const log = (d: DB, actor: string, action: string, target: string): DB => ({
    ...d, audit: [{ id: uid('log'), actor, action, target, at: nowIso() }, ...d.audit],
  })
  const notify = (d: DB, userId: string, text: string): DB => ({
    ...d, notices: [{ id: uid('n'), userId, text, at: nowIso(), read: false }, ...d.notices],
  })

  const store: Store = {
    ...db, me, myApplication, toasts, toast, dismissToast, matchDonors,

    login: (email, password, portal) => {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (!u) return 'Incorrect email or password.'
      if (portal === 'admin' && u.role !== 'admin') return 'This account is not an admin account.'
      if (portal === 'general' && u.role === 'admin') return 'Admins must sign in through the admin portal.'
      setDb((d) => ({ ...d, sessionId: u.id }))
      return null
    },

    register: (v) => {
      if (db.users.some((u) => u.email.toLowerCase() === v.email.trim().toLowerCase())) return 'An account with this email already exists.'
      const id = uid('u')
      const user: User = { id, name: v.name.trim(), email: v.email.trim(), password: v.password, role: v.role, area: v.area }
      setDb((d) => {
        let n: DB = { ...d, users: [...d.users, user], sessionId: id }
        if (v.role === 'doctor') {
          const app: DoctorApplication = {
            id: uid('app'), userId: id, name: v.name.trim(), specialty: v.specialty ?? 'General Medicine',
            regNo: v.regNo ?? '', area: v.area, experience: v.experience ?? 0, status: 'Pending review', createdAt: nowIso(),
          }
          n = { ...n, applications: [app, ...n.applications] }
          n = log(n, v.name, 'Doctor application submitted', app.id)
        }
        return n
      })
      return null
    },

    logout: () => setDb((d) => ({ ...d, sessionId: null })),
    resetDemo: () => { setDb(initial()); toast('info', 'Demo data reset.') },

    bookAppointment: (v) => {
      if (!me) return 'Please sign in first.'
      const p = db.providers.find((x) => x.id === v.providerId)
      if (!p || !p.verified || p.suspended) return 'This provider is not available for booking.'
      const taken = db.appointments.some((a) => a.providerId === v.providerId && a.date === v.date && a.slot === v.slot && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))
      if (taken) return 'That slot was just taken. Please choose another.'
      const appt: Appointment = {
        id: uid('a'), patientId: me.id, patientName: me.name, providerId: p.id, providerName: p.name,
        mode: v.mode, date: v.date, slot: v.slot, reason: v.reason, status: 'Requested', createdAt: nowIso(),
      }
      setDb((d) => {
        let n: DB = { ...d, appointments: [appt, ...d.appointments] }
        const docUser = d.users.find((u) => u.providerId === p.id)
        if (docUser) n = notify(n, docUser.id, `New appointment request from ${me.name} for ${v.date} ${v.slot}.`)
        return n
      })
      return null
    },

    setAppointmentStatus: (id, status, patch) => {
      setDb((d) => {
        const a = d.appointments.find((x) => x.id === id)
        if (!a) return d
        let n: DB = { ...d, appointments: d.appointments.map((x) => (x.id === id ? { ...x, status, ...patch } : x)) }
        n = notify(n, a.patientId, `Your appointment with ${a.providerName} is now: ${status}.`)
        return n
      })
    },

    createAssist: (v) => {
      const matches = v.type === 'blood' && v.group ? matchDonors(v.group, v.area).map((m) => m.id) : undefined
      const req: AssistRequest = {
        ...v, id: uid('r'), patientId: me?.id ?? 'anon', patientName: me?.name ?? 'Guest',
        status: v.type === 'blood' && matches && matches.length > 0 ? 'Matching' : 'Received',
        matches, createdAt: nowIso(),
      }
      setDb((d) => ({ ...d, assists: [req, ...d.assists] }))
      return req
    },

    setAssistStatus: (id, status) => {
      setDb((d) => {
        const r = d.assists.find((x) => x.id === id)
        if (!r) return d
        let n: DB = { ...d, assists: d.assists.map((x) => (x.id === id ? { ...x, status } : x)) }
        n = notify(n, r.patientId, `Your ${r.type} request is now: ${status}.`)
        if (me?.role === 'admin') n = log(n, me.name, `Request status set to ${status}`, id)
        return n
      })
    },

    createTask: (v) => {
      if (!me) return
      const t: Task = { ...v, id: uid('t'), patientId: me.id, patientName: me.name, status: 'Available', createdAt: nowIso(), updatedAt: nowIso() }
      setDb((d) => ({ ...d, tasks: [t, ...d.tasks] }))
    },

    // In production this MUST be a Firestore transaction / Cloud Function so two volunteers cannot claim one task.
    taskAction: (id, action, note) => {
      const t = db.tasks.find((x) => x.id === id)
      if (!t || !me) return 'Task not found.'
      const next: Record<string, TaskStatus> = { accept: 'Assigned', start: 'In progress', complete: 'Completed', cancel: 'Cancelled', update: t.status }
      if (action === 'update' && !(t.volunteerId === me.id && ['Assigned', 'In progress'].includes(t.status))) return 'You can only update your own active task.'
      if (action === 'accept' && t.status !== 'Available') return 'Someone else already accepted this task.'
      if (action === 'start' && !(t.status === 'Assigned' && t.volunteerId === me.id)) return 'You can only start your own assigned task.'
      if (action === 'complete' && !(t.status === 'In progress' && t.volunteerId === me.id)) return 'Start the task before completing it.'
      if (action === 'cancel' && !(t.patientId === me.id && ['Available', 'Assigned'].includes(t.status))) return 'This task cannot be cancelled now.'
      setDb((d) => {
        const patch: Partial<Task> = { status: next[action], updatedAt: nowIso() }
        if (action === 'accept') { patch.volunteerId = me.id; patch.volunteerName = me.name }
        if (note) patch.progressNote = note
        let n: DB = { ...d, tasks: d.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)) }
        n = notify(n, t.patientId, action === 'update' ? `Volunteer update on your ${t.category.toLowerCase()} request: ${note ?? 'progress made'}` : `Your ${t.category.toLowerCase()} request is now: ${next[action]}.`)
        return n
      })
      return null
    },

    resubmitApplication: (note) => {
      setDb((d) => {
        const app = d.applications.find((a) => a.userId === me?.id)
        if (!app || app.status !== 'Correction requested') return d
        return log({ ...d, applications: d.applications.map((a) => (a.id === app.id ? { ...a, status: 'Pending review', adminNote: undefined } : a)) }, me?.name ?? 'doctor', `Application resubmitted: ${note}`, app.id)
      })
    },

    // In production only a trusted admin Cloud Function may do this.
    reviewApplication: (id, status, note) => {
      if (me?.role !== 'admin') return
      setDb((d) => {
        const app = d.applications.find((a) => a.id === id)
        if (!app) return d
        let n: DB = { ...d, applications: d.applications.map((a) => (a.id === id ? { ...a, status, adminNote: note } : a)) }
        if (status === 'Approved') {
          const pid = uid('d')
          const provider: Provider = {
            id: pid, kind: 'doctor', name: `${app.name}`, specialty: app.specialty, area: app.area, modes: ['online', 'offline'],
            rating: 0, experience: app.experience, verified: true, about: 'Verified by CareBridge admin review (demo). Sample profile text.',
            slots: ['10:00', '11:00', '15:00', '16:00'],
          }
          n = { ...n, providers: [...n.providers, provider], users: n.users.map((u) => (u.id === app.userId ? { ...u, providerId: pid } : u)) }
        }
        if (status === 'Suspended') {
          const u = n.users.find((x) => x.id === app.userId)
          if (u?.providerId) n = { ...n, providers: n.providers.map((p) => (p.id === u.providerId ? { ...p, suspended: true } : p)) }
        }
        if (app.userId) n = notify(n, app.userId, `Your doctor application status: ${status}.${note ? ' Note: ' + note : ''}`)
        return log(n, me.name, `Doctor application ${status}`, `${app.name} (${id})`)
      })
    },

    setProviderSuspended: (id, suspended) => {
      if (me?.role !== 'admin') return
      setDb((d) => log({ ...d, providers: d.providers.map((p) => (p.id === id ? { ...p, suspended } : p)) }, me.name, suspended ? 'Provider suspended' : 'Provider reinstated', id))
    },

    markNoticesRead: () => setDb((d) => ({ ...d, notices: d.notices.map((n) => (n.userId === d.sessionId ? { ...n, read: true } : n)) })),
  }

  const value = useMemo(() => store, [store]) // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
