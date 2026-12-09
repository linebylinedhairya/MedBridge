import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  Appointment, ApptStatus, AssistRequest, AssistStatus, AuditLog, DoctorApplication, DoctorChat, DoctorChatMessage, DoctorComplaint, DoctorComplaintStatus, Donor, Notice,
  Provider, Rating, Role, Task, TaskStatus, TransportRequest, User, VerifStatus, VolunteerProfile,
} from './types'
import {
  seedAppointments, seedApplications, seedAssist, seedAudit, seedDonors, seedProviders, seedRatings, seedTasks, seedUsers, seedVolunteers,
} from './data'

/**
 * Local-only Judge Demo store. Firebase mode lives in firebaseStore.tsx.
 * Both providers implement this shared store contract for the same screens.
 */
export interface DB {
  users: User[]
  providers: Provider[]
  donors: Donor[]
  appointments: Appointment[]
  assists: AssistRequest[]
  tasks: Task[]
  applications: DoctorApplication[]
  audit: AuditLog[]
  notices: Notice[]
  volunteers: VolunteerProfile[]
  ratings: Rating[]
  doctorComplaints: DoctorComplaint[]
  rides: TransportRequest[]
  sessionId: string | null
}

const KEY = 'carebridge-demo-v2'
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`
const nowIso = () => new Date().toISOString()

const initial = (): DB => ({
  users: seedUsers, providers: seedProviders, donors: seedDonors, appointments: seedAppointments,
  assists: seedAssist, tasks: seedTasks, applications: seedApplications, audit: seedAudit, notices: [],
  volunteers: seedVolunteers, ratings: seedRatings, doctorComplaints: [], rides: [], sessionId: null,
})

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial(), ...(JSON.parse(raw) as Partial<DB>) }
  } catch { /* ignore */ }
  return initial()
}

export interface Toast { id: string; kind: 'success' | 'error' | 'info'; text: string }

export type MaybePromise<T> = T | Promise<T>
export interface AuthResult { user?: User; error?: string }

export interface Store extends DB {
  mode: 'demo' | 'firebase'
  firebaseAvailable: boolean
  switchMode: (mode: 'demo' | 'firebase') => void
  ready: boolean
  me: User | null
  myApplication: DoctorApplication | null
  toasts: Toast[]
  toast: (kind: Toast['kind'], text: string) => void
  dismissToast: (id: string) => void
  login: (email: string, password: string, portal: 'general' | 'admin') => MaybePromise<AuthResult>
  sendPasswordReset: (email: string) => MaybePromise<void>
  register: (v: { name: string; email: string; password: string; role: Exclude<Role, 'admin'>; area: string; specialty?: string; regNo?: string; experience?: number; licenseFile?: File; about?: string }) => MaybePromise<AuthResult>
  logout: () => MaybePromise<void>
  resetDemo: () => MaybePromise<void>
  bookAppointment: (v: Pick<Appointment, 'providerId' | 'mode' | 'date' | 'slot' | 'reason'>) => MaybePromise<string | null>
  setAppointmentStatus: (id: string, status: ApptStatus, patch?: { date?: string; slot?: string }) => MaybePromise<void>
  createAssist: (v: Omit<AssistRequest, 'id' | 'patientId' | 'patientName' | 'status' | 'createdAt' | 'matches'>) => MaybePromise<AssistRequest>
  setAssistStatus: (id: string, status: AssistStatus) => MaybePromise<void>
  createTask: (v: Pick<Task, 'category' | 'area' | 'details'>) => MaybePromise<void>
  taskAction: (id: string, action: 'accept' | 'start' | 'complete' | 'cancel' | 'update', note?: string) => MaybePromise<string | null>
  resubmitApplication: (note: string) => MaybePromise<void>
  reviewApplication: (id: string, status: VerifStatus, note: string) => MaybePromise<void>
  setProviderSuspended: (id: string, suspended: boolean, reason?: string) => MaybePromise<void>
  createDoctorComplaint: (values: Pick<DoctorComplaint, 'providerId' | 'providerName' | 'category' | 'details' | 'appointmentId'>) => MaybePromise<void>
  reviewDoctorComplaint: (id: string, status: DoctorComplaintStatus, note: string) => MaybePromise<void>
  markNoticesRead: () => MaybePromise<void>
  matchDonors: (group: string, area: string) => Donor[]
  registerDonor: (v: { group: string; area: string; bloodBankName: string; bloodBankRegistration: string; bloodBankPhone: string; proofFile: File }) => MaybePromise<void>
  reviewDonor: (id: string, status: Donor['verificationStatus'], note: string) => MaybePromise<void>
  downloadDonorProof: (donorId: string) => Promise<void>
  setDonorAvailability: (available: boolean) => MaybePromise<void>
  setDoctorOnline: (available: boolean) => Promise<number>
  rescheduleAppointment: (id: string, providerId: string, date: string, slot: string) => Promise<void>
  setDoctorAvailability: (slots: string[], availableDays: number[]) => MaybePromise<void>
  setDoctorPhoto: (file: File) => MaybePromise<void>
  startDoctorChat: (providerId: string) => MaybePromise<string>
  sendDoctorMessage: (chatId: string, body: string) => MaybePromise<void>
  submitRating: (v: { targetType: 'doctor'; appointmentId: string; rating: number; comment: string } | { targetType: 'volunteer'; taskId: string; rating: number; comment: string }) => MaybePromise<void>
  downloadLicense: (applicationId: string) => Promise<void>
  bookTransport: (v: Omit<TransportRequest, 'id' | 'patientId' | 'patientName' | 'hospitalName' | 'status' | 'createdAt'>) => MaybePromise<void>
  setTransportStatus: (id: string, status: TransportRequest['status']) => MaybePromise<void>
}

export const Ctx = createContext<Store | null>(null)

export function DemoStoreProvider({ children, firebaseAvailable = false }: { children: ReactNode; firebaseAvailable?: boolean }) {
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
      .filter((d) => d.group === group && d.available && d.consent && d.verificationStatus === 'Approved')
      .sort((a, b) => Number(b.area === area) - Number(a.area === area))
  }, [db.donors])

  const log = (d: DB, actor: string, action: string, target: string): DB => ({
    ...d, audit: [{ id: uid('log'), actor, action, target, at: nowIso() }, ...d.audit],
  })
  const notify = (d: DB, userId: string, text: string): DB => ({
    ...d, notices: [{ id: uid('n'), userId, text, at: nowIso(), read: false }, ...d.notices],
  })

  const store: Store = {
    ...db, mode: 'demo', firebaseAvailable, ready: true,
    switchMode: (mode) => { if (mode === 'firebase' && !firebaseAvailable) return; localStorage.setItem('carebridge-mode', mode); window.location.reload() },
    me, myApplication, toasts, toast, dismissToast, matchDonors,

    login: (email, password, portal) => {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (!u) return { error: 'Incorrect email or password.' }
      if (portal === 'admin' && u.role !== 'admin') return { error: 'This account is not an admin account.' }
      if (portal === 'general' && u.role === 'admin') return { error: 'Admins must sign in through the admin portal.' }
      setDb((d) => ({ ...d, sessionId: u.id }))
      return { user: u }
    },
    sendPasswordReset: async () => { throw new Error('Email password reset is available for Firebase accounts only.') },

    register: (v) => {
      if (db.users.some((u) => u.email.toLowerCase() === v.email.trim().toLowerCase())) return { error: 'An account with this email already exists.' }
      const id = uid('u')
      const user: User = { id, name: v.name.trim(), email: v.email.trim(), password: v.password, role: v.role, area: v.area, about: v.about }
      setDb((d) => {
        let n: DB = { ...d, users: [...d.users, user], sessionId: id }
        if (v.role === 'doctor') {
          const app: DoctorApplication = {
            id: uid('app'), userId: id, name: v.name.trim(), specialty: v.specialty ?? 'General Medicine',
            regNo: v.regNo ?? '', area: v.area, experience: v.experience ?? 0, status: 'Pending review', createdAt: nowIso(), licenseFileName: v.licenseFile?.name,
          }
          n = { ...n, applications: [app, ...n.applications] }
          n = log(n, v.name, 'Doctor application submitted', app.id)
        }
        if (v.role === 'volunteer') n = { ...n, volunteers: [{ id, name: user.name, area: v.area, about: v.about || 'MedBridge community volunteer.', rating: 0, reviewCount: 0, available: true }, ...n.volunteers] }
        return n
      })
      return { user }
    },

    logout: () => setDb((d) => ({ ...d, sessionId: null })),
    resetDemo: () => {
      setDb((current) => ({ ...initial(), sessionId: seedUsers.some((user) => user.id === current.sessionId) ? current.sessionId : null }))
      toast('info', 'Demo data reset. You can replay the sample workflows.')
    },

    bookAppointment: (v) => {
      if (!me) return 'Please sign in first.'
      const p = db.providers.find((x) => x.id === v.providerId)
      if (!p || !p.verified || p.suspended || p.available === false) return 'This provider is not available for booking.'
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
            rating: 0, experience: app.experience, verified: true, about: 'Verified by MedBridge admin review (demo). Sample profile text.',
            slots: ['10:00', '11:00', '15:00', '16:00'], availableDays: [1, 2, 3, 4, 5],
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

    setProviderSuspended: (id, suspended, reason) => {
      if (me?.role !== 'admin') throw new Error('Only admins can suspend or reinstate providers.')
      const provider = db.providers.find((item) => item.id === id)
      if (!provider) throw new Error('Provider not found.')
      if (suspended && (reason?.trim().length ?? 0) < 10) throw new Error('Add a patient-facing explanation of at least 10 characters.')
      setDb((current) => {
        const active = suspended ? current.appointments.filter((appointment) => appointment.providerId === id && appointment.date >= new Date().toISOString().slice(0, 10) && ['Requested', 'Confirmed', 'Rescheduled'].includes(appointment.status)) : []
        let next: DB = {
          ...current,
          providers: current.providers.map((item) => item.id === id ? { ...item, suspended, suspensionReason: suspended ? reason?.trim() : undefined } : item),
          appointments: current.appointments.map((appointment) => active.some((item) => item.id === appointment.id) ? { ...appointment, status: 'Disrupted', disruptedFromProviderId: id, disruptedFromProviderName: provider.name, disruptionReason: reason?.trim() } : appointment),
        }
        for (const appointment of active) next = notify(next, appointment.patientId, `Your appointment with ${provider.name} was disrupted. ${reason?.trim()}`)
        return log(next, me.name, suspended ? `Provider suspended: ${reason?.trim()}` : 'Provider reinstated', id)
      })
    },

    createDoctorComplaint: (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to report a concern.')
      const provider = db.providers.find((item) => item.id === values.providerId && item.kind === 'doctor')
      if (!provider) throw new Error('Doctor not found.')
      if (values.appointmentId && !db.appointments.some((appointment) => appointment.id === values.appointmentId && appointment.patientId === me.id && appointment.providerId === provider.id)) throw new Error('Select one of your appointments with this doctor.')
      const complaint: DoctorComplaint = { ...values, id: uid('complaint'), patientId: me.id, patientName: me.name, status: 'Pending review', createdAt: nowIso() }
      setDb((current) => ({ ...current, doctorComplaints: [complaint, ...current.doctorComplaints] }))
    },

    reviewDoctorComplaint: (id, status, note) => {
      if (me?.role !== 'admin') throw new Error('Only admins can review doctor complaints.')
      const complaint = db.doctorComplaints.find((item) => item.id === id)
      if (!complaint) throw new Error('Complaint not found.')
      if (status === 'Dismissed' && note.trim().length < 5) throw new Error('Add a short explanation before dismissing a complaint.')
      setDb((current) => {
        const next: DB = { ...current, doctorComplaints: current.doctorComplaints.map((item) => item.id === id ? { ...item, status, adminNote: note.trim() || undefined } : item) }
        return log(notify(next, complaint.patientId, `Your report about ${complaint.providerName} is now ${status}.${note.trim() ? ` Admin note: ${note.trim()}` : ''}`), me.name, `Doctor complaint ${status.toLowerCase()}`, id)
      })
    },

    markNoticesRead: () => setDb((d) => ({ ...d, notices: d.notices.map((n) => (n.userId === d.sessionId ? { ...n, read: true } : n)) })),
    registerDonor: (values) => {
      if (!me) throw new Error('Sign in before registering as a donor.')
      const existing = db.donors.find((donor) => donor.ownerUid === me.id)
      if (existing && existing.verificationStatus !== 'Rejected') throw new Error('You already have a donor application in review or approved.')
      const donor: Donor = { ...existing, id: existing?.id ?? uid('donor'), ownerUid: me.id, alias: existing?.alias ?? 'Community donor', group: values.group, area: values.area, available: false, consent: true, verificationStatus: 'Pending review', bloodBankName: values.bloodBankName, bloodBankRegistration: values.bloodBankRegistration, bloodBankPhone: values.bloodBankPhone, proofFileName: values.proofFile.name, submittedAt: nowIso(), reviewNote: undefined }
      setDb((d) => ({ ...d, donors: existing ? d.donors.map((item) => item.id === existing.id ? donor : item) : [donor, ...d.donors], audit: [{ id: uid('log'), actor: me.name, action: 'Blood donor verification submitted', target: donor.id, at: nowIso() }, ...d.audit] }))
    },
    reviewDonor: (id, status, note) => {
      if (me?.role !== 'admin') throw new Error('Only an admin can review donor applications.')
      setDb((d) => {
        const donor = d.donors.find((item) => item.id === id)
        if (!donor) return d
        let next: DB = { ...d, donors: d.donors.map((item) => item.id === id ? { ...item, verificationStatus: status, available: status === 'Approved', reviewNote: note } : item), audit: [{ id: uid('log'), actor: me.name, action: `Blood donor ${status.toLowerCase()}`, target: id, at: nowIso() }, ...d.audit] }
        if (donor.ownerUid) next = notify(next, donor.ownerUid, `Your donor application was ${status.toLowerCase()}.${note ? ` Reviewer note: ${note}` : ''}`)
        return next
      })
    },
    downloadDonorProof: async (donorId) => { const donor = db.donors.find((item) => item.id === donorId); if (!donor?.proofFileName) throw new Error('No sample proof document is attached.') },
    setDonorAvailability: (available) => {
      if (!me) throw new Error('Sign in before changing donor availability.')
      setDb((d) => ({ ...d, donors: d.donors.map((donor) => donor.ownerUid === me.id && donor.verificationStatus === 'Approved' ? { ...donor, available } : donor) }))
    },
    setDoctorAvailability: (slots, availableDays) => {
      if (!me?.providerId) throw new Error('A verified doctor profile is required to edit availability.')
      setDb((d) => ({ ...d, providers: d.providers.map((provider) => provider.id === me.providerId ? { ...provider, slots, availableDays } : provider) }))
    },
    setDoctorPhoto: async () => { throw new Error('Profile photo uploads require a Firebase doctor account.') },
    startDoctorChat: async () => { throw new Error('Private doctor chats require a Firebase account.') },
    sendDoctorMessage: async () => { throw new Error('Private doctor chats require a Firebase account.') },
    setDoctorOnline: async (available) => {
      if (!me?.providerId || me.role !== 'doctor') throw new Error('A verified doctor profile is required.')
      const affected = db.appointments.filter((a) => a.providerId === me.providerId && a.date >= new Date().toISOString().slice(0, 10) && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))
      setDb((d) => ({ ...d, providers: d.providers.map((p) => p.id === me.providerId ? { ...p, available } : p), appointments: d.appointments.map((a) => affected.some((x) => x.id === a.id) && !available ? { ...a, status: 'Disrupted', disruptedFromProviderId: a.providerId, disruptedFromProviderName: a.providerName } : a), notices: !available ? [...affected.map((a) => ({ id: uid('n'), userId: a.patientId, text: `Your appointment with ${a.providerName} is disrupted because the doctor is unavailable. Please choose another provider or slot.`, at: nowIso(), read: false })), ...d.notices] : d.notices }))
      return available ? 0 : affected.length
    },
    rescheduleAppointment: async (id, providerId, date, slot) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to reschedule.')
      const appointment = db.appointments.find((a) => a.id === id && a.patientId === me.id)
      const provider = db.providers.find((p) => p.id === providerId && p.kind === 'doctor' && p.verified && !p.suspended && p.available !== false)
      if (!appointment || appointment.status !== 'Disrupted') throw new Error('This appointment is no longer awaiting a replacement.')
      if (!provider) throw new Error('Choose an available verified doctor.')
      if (db.appointments.some((a) => a.id !== id && a.providerId === providerId && a.date === date && a.slot === slot && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))) throw new Error('That slot was just taken. Choose another.')
      setDb((d) => ({ ...d, appointments: d.appointments.map((a) => a.id === id ? { ...a, providerId, providerName: provider.name, date, slot, status: 'Rescheduled' } : a), notices: [{ id: uid('n'), userId: me.id, text: `Your replacement appointment is confirmed with ${provider.name} on ${date} at ${slot}.`, at: nowIso(), read: false }, ...d.notices] }))
    },
    submitRating: (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to leave a rating.')
      const target = values.targetType === 'doctor'
        ? db.appointments.find((appointment) => appointment.id === values.appointmentId && appointment.patientId === me.id && appointment.status === 'Completed')
        : db.tasks.find((task) => task.id === values.taskId && task.patientId === me.id && task.status === 'Completed')
      if (!target) throw new Error('Ratings are available after a completed appointment or task.')
      if (db.ratings.some((review) => values.targetType === 'doctor' ? review.appointmentId === values.appointmentId : review.taskId === values.taskId)) throw new Error('You already rated this experience.')
      const targetId = values.targetType === 'doctor' ? (target as Appointment).providerId : (target as Task).volunteerId
      if (!targetId) throw new Error('There is no assigned provider to rate.')
      const review: Rating = { id: uid('rating'), targetType: values.targetType, targetId, ...(values.targetType === 'doctor' ? { appointmentId: values.appointmentId } : { taskId: values.taskId }), patientId: me.id, reviewerName: me.name, rating: values.rating, comment: values.comment.trim(), createdAt: nowIso() }
      setDb((d) => {
        const ratings = [review, ...d.ratings]
        if (values.targetType === 'doctor') {
          const matching = ratings.filter((item) => item.targetType === 'doctor' && item.targetId === targetId)
          return { ...d, ratings, providers: d.providers.map((p) => p.id === targetId ? { ...p, rating: matching.reduce((sum, item) => sum + item.rating, 0) / matching.length, reviewCount: matching.length } : p) }
        }
        const matching = ratings.filter((item) => item.targetType === 'volunteer' && item.targetId === targetId)
        return { ...d, ratings, volunteers: d.volunteers.map((v) => v.id === targetId ? { ...v, rating: matching.reduce((sum, item) => sum + item.rating, 0) / matching.length, reviewCount: matching.length } : v) }
      })
    },
    downloadLicense: async (applicationId) => { const app = db.applications.find((item) => item.id === applicationId); if (!app?.licenseFileName) throw new Error('No license document was attached to this sample application.') },
    bookTransport: (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to request transport.')
      const hospital = db.providers.find((p) => p.id === values.hospitalId)
      if (!hospital) throw new Error('Choose a hospital from the directory.')
      const ride: TransportRequest = { ...values, hospitalName: hospital.name, id: uid('ride'), patientId: me.id, patientName: me.name, status: 'Requested', createdAt: nowIso() }
      setDb((d) => ({ ...d, rides: [ride, ...d.rides] }))
    },
    setTransportStatus: (id, status) => setDb((d) => ({ ...d, rides: d.rides.map((ride) => ride.id === id ? { ...ride, status } : ride) })),
  }

  const value = useMemo(() => store, [store]) // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
