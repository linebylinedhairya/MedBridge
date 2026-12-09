import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  addDoc, collection, doc, getDoc, onSnapshot, query, runTransaction, setDoc, updateDoc, where, writeBatch,
  type DocumentData, type Query, type Unsubscribe,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { getBytes, ref as storageRef, uploadBytes } from 'firebase/storage'
import type {
  Appointment, ApptStatus, AssistRequest, AssistStatus, AuditLog, DoctorApplication, Donor, Notice,
  Provider, Rating, Role, Task, TaskStatus, TransportRequest, User, VerifStatus, VolunteerProfile,
} from './types'
import { seedDonors, seedProviders } from './data'
import { AuthResult, Ctx, DB, Store, Toast } from './store'
import { firebaseAuth, firebaseStorage, firestore } from './firebase'

const nowIso = () => new Date().toISOString()
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`
const message = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please try again.'
const emptyDB = (): DB => ({
  users: [], providers: [], donors: seedDonors, appointments: [], assists: [], tasks: [], applications: [], audit: [], notices: [], volunteers: [], ratings: [], rides: [], sessionId: null,
})

function records<T>(q: Query<DocumentData>, update: (items: T[]) => void, fail: (error: unknown) => void): Unsubscribe {
  return onSnapshot(q, (snap) => update(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T)), fail)
}

function profileFrom(data: DocumentData, id: string): User {
  return { ...data, id, password: undefined } as User
}

export function FirebaseStoreProvider({ children }: { children: ReactNode }) {
  if (!firebaseAuth || !firestore || !firebaseStorage) throw new Error('Firebase is not configured.')
  const auth = firebaseAuth
  const db = firestore
  const storage = firebaseStorage
  const [state, setState] = useState<DB>(emptyDB)
  const [me, setMe] = useState<User | null>(null)
  const [authUid, setAuthUid] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismissToast = useCallback((id: string) => setToasts((current) => current.filter((t) => t.id !== id)), [])
  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = uid('toast')
    setToasts((current) => [...current, { id, kind, text }])
    window.setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 4500)
  }, [])
  const switchMode = useCallback((mode: 'demo' | 'firebase') => {
    localStorage.setItem('carebridge-mode', mode)
    window.location.reload()
  }, [])

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    if (!user) {
      setAuthUid(null)
      setMe(null)
      setState(emptyDB())
      setReady(true)
      return
    }
    try {
      const snap = await getDoc(doc(db, 'users', user.uid))
      if (!snap.exists()) {
        await signOut(auth)
        toast('error', 'Your account profile is missing. Ask an administrator to finish setup.')
        return
      }
      const profile = profileFrom(snap.data(), user.uid)
      setAuthUid(user.uid)
      setMe(profile)
      setState((current) => ({ ...current, sessionId: user.uid, users: profile.role === 'admin' ? current.users : [profile] }))
      setReady(true)
    } catch (error) {
      toast('error', `Could not load your Firebase profile: ${message(error)}`)
      setReady(true)
    }
  }), [auth, db, toast])

  useEffect(() => {
    const fail = (name: string) => (error: unknown) => toast('error', `Could not load ${name}: ${message(error)}`)
    const providersStop = records<Provider>(collection(db, 'providers'), (items) => setState((current) => ({ ...current, providers: items })), fail('providers'))
    const donorsStop = records<Donor>(collection(db, 'donors'), (items) => setState((current) => ({ ...current, donors: items })), fail('donors'))
    const volunteersStop = records<VolunteerProfile>(collection(db, 'volunteers'), (items) => setState((current) => ({ ...current, volunteers: items })), fail('volunteer profiles'))
    return () => { providersStop(); donorsStop(); volunteersStop() }
  }, [db, toast])

  useEffect(() => {
    if (!authUid) return
    return onSnapshot(doc(db, 'users', authUid), (snap) => {
      if (!snap.exists()) return
      const profile = profileFrom(snap.data(), authUid)
      setMe(profile)
      setState((current) => ({ ...current, sessionId: authUid, users: profile.role === 'admin' ? current.users : [profile] }))
    }, (error) => toast('error', `Could not refresh your profile: ${message(error)}`))
  }, [authUid, db, toast])

  useEffect(() => {
    if (!me) return
    const unsubs: Unsubscribe[] = []
    const fail = (label: string) => (error: unknown) => toast('error', `${label}: ${message(error)}`)
    const listen = <T,>(name: string, q: Query<DocumentData>, key: keyof DB) => {
      unsubs.push(records<T>(q, (items) => setState((current) => ({ ...current, [key]: items })), fail(`Could not load ${name}`)))
    }

    listen<Rating>('ratings', collection(db, 'ratings'), 'ratings')
    listen<Task>('support tasks', collection(db, 'tasks'), 'tasks')
    listen<Notice>('notifications', query(collection(db, 'notices'), where('userId', '==', me.id)), 'notices')
    if (me.role === 'admin') {
      listen<User>('users', collection(db, 'users'), 'users')
      listen<Appointment>('appointments', collection(db, 'appointments'), 'appointments')
      listen<AssistRequest>('medical requests', collection(db, 'assists'), 'assists')
      listen<TransportRequest>('transport requests', collection(db, 'rides'), 'rides')
      listen<DoctorApplication>('doctor applications', collection(db, 'applications'), 'applications')
      listen<AuditLog>('audit logs', collection(db, 'auditLogs'), 'audit')
    } else {
      setState((current) => ({ ...current, users: [me] }))
      if (me.role === 'patient') {
        listen<Appointment>('appointments', query(collection(db, 'appointments'), where('patientId', '==', me.id)), 'appointments')
        listen<AssistRequest>('medical requests', query(collection(db, 'assists'), where('patientId', '==', me.id)), 'assists')
        listen<TransportRequest>('transport requests', query(collection(db, 'rides'), where('patientId', '==', me.id)), 'rides')
      }
      if (me.role === 'doctor' && me.providerId) {
        listen<Appointment>('appointments', query(collection(db, 'appointments'), where('providerId', '==', me.providerId)), 'appointments')
      }
      if (me.role === 'doctor') {
        listen<DoctorApplication>('doctor applications', query(collection(db, 'applications'), where('userId', '==', me.id)), 'applications')
      }
    }
    return () => unsubs.forEach((stop) => stop())
  }, [db, me, toast])

  const myApplication = me ? state.applications.find((app) => app.userId === me.id) ?? null : null
  const matchDonors = useCallback((group: string, area: string) => state.donors
    .filter((donor) => donor.group === group && donor.available && donor.consent)
    .sort((a, b) => Number(b.area === area) - Number(a.area === area)), [state.donors])

  const store: Store = {
    ...state,
    mode: 'firebase', firebaseAvailable: true, ready, me, myApplication, toasts, toast, dismissToast, switchMode,
    login: async (email, password, portal): Promise<AuthResult> => {
      try {
        const result = await signInWithEmailAndPassword(auth, email.trim(), password)
        const profileSnap = await getDoc(doc(db, 'users', result.user.uid))
        if (!profileSnap.exists()) {
          await signOut(auth)
          return { error: 'Your account profile is missing. Ask an administrator to finish setup.' }
        }
        const profile = profileFrom(profileSnap.data(), result.user.uid)
        if (portal === 'admin' && profile.role !== 'admin') {
          await signOut(auth)
          return { error: 'This account is not assigned the admin role.' }
        }
        if (portal === 'general' && profile.role === 'admin') {
          await signOut(auth)
          return { error: 'Admins must sign in through the admin portal.' }
        }
        setMe(profile)
        setState((current) => ({ ...current, sessionId: profile.id, users: profile.role === 'admin' ? current.users : [profile] }))
        return { user: profile }
      } catch (error) { return { error: message(error) } }
    },
    register: async (values): Promise<AuthResult> => {
      try {
        if (values.role === 'doctor' && !values.licenseFile) return { error: 'Upload your medical license before applying.' }
        const credential = await createUserWithEmailAndPassword(auth, values.email.trim(), values.password)
        const profile: User = {
          id: credential.user.uid, name: values.name.trim(), email: values.email.trim(), role: values.role, area: values.area,
          ...(values.about ? { about: values.about } : {}),
        }
        const batch = writeBatch(db)
        batch.set(doc(db, 'users', profile.id), profile)
        if (values.role === 'volunteer') {
          const volunteer: VolunteerProfile = { id: profile.id, name: profile.name, area: values.area, about: values.about || 'CareBridge community volunteer.', rating: 0, reviewCount: 0, available: true }
          batch.set(doc(db, 'volunteers', profile.id), volunteer)
        }
        if (values.role === 'doctor') {
          const file = values.licenseFile!
          const extension = file.name.split('.').pop()?.toLowerCase() || 'file'
          const path = `doctor-licenses/${profile.id}/${uid('license')}.${extension}`
          await uploadBytes(storageRef(storage, path), file, { contentType: file.type })
          const application: DoctorApplication = {
            id: profile.id, userId: profile.id, name: profile.name, specialty: values.specialty ?? 'General Medicine',
            regNo: values.regNo ?? '', area: values.area, experience: values.experience ?? 0,
            status: 'Pending review', createdAt: nowIso(), licensePath: path, licenseFileName: file.name,
          }
          batch.set(doc(db, 'applications', profile.id), application)
        }
        await batch.commit()
        setMe(profile)
        setState((current) => ({ ...current, users: [profile], sessionId: profile.id }))
        return { user: profile }
      } catch (error) {
        const current = auth.currentUser
        if (current) { try { await deleteUser(current) } catch { /* keep the original error */ } }
        return { error: message(error) }
      }
    },
    logout: async () => { await signOut(auth); setAuthUid(null); setMe(null); setState(emptyDB()) },
    resetDemo: () => toast('info', 'Judge demo data is stored separately. Switch to Judge Demo to reset it.'),
    bookAppointment: async (values) => {
      if (!me || me.role !== 'patient') return 'Sign in as a patient to book.'
      const provider = state.providers.find((item) => item.id === values.providerId)
      if (!provider || !provider.verified || provider.suspended) return 'This provider is not available for booking.'
      const id = `${values.providerId}_${values.date}_${values.slot.replace(':', '-')}`
      try {
        await runTransaction(db, async (tx) => {
          const ref = doc(db, 'appointments', id)
          const existing = await tx.get(ref)
          if (existing.exists()) throw new Error('That slot was just taken. Please choose another.')
          const appointment: Appointment = {
            ...values, id, patientId: me.id, patientName: me.name, providerName: provider.name,
            status: 'Requested', createdAt: nowIso(),
          }
          tx.set(ref, appointment)
        })
        return null
      } catch (error) { return message(error) }
    },
    setAppointmentStatus: async (id, status, patch) => { await updateDoc(doc(db, 'appointments', id), { status, ...patch }) },
    createAssist: async (values) => {
      if (!me) throw new Error('Sign in before submitting a request.')
      const matches = values.type === 'blood' && values.group ? matchDonors(values.group, values.area).map((d) => d.id) : undefined
      const request: Omit<AssistRequest, 'id'> = {
        ...values, patientId: me.id, patientName: me.name,
        status: values.type === 'blood' && matches?.length ? 'Matching' : 'Received', matches, createdAt: nowIso(),
      }
      const ref = await addDoc(collection(db, 'assists'), request)
      return { ...request, id: ref.id }
    },
    setAssistStatus: async (id, status) => { await updateDoc(doc(db, 'assists', id), { status }) },
    createTask: async (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to request support.')
      await addDoc(collection(db, 'tasks'), { ...values, patientId: me.id, patientName: 'Patient', status: 'Available', createdAt: nowIso(), updatedAt: nowIso() })
    },
    taskAction: async (id, action, note) => {
      if (!me) return 'Sign in to update this task.'
      const ref = doc(db, 'tasks', id)
      try {
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref)
          if (!snap.exists()) throw new Error('Task not found.')
          const task = snap.data() as Task
          const next: Record<string, TaskStatus> = { accept: 'Assigned', start: 'In progress', complete: 'Completed', cancel: 'Cancelled', update: task.status }
          if (action === 'accept' && task.status !== 'Available') throw new Error('Someone else already accepted this task.')
          if (action === 'start' && !(task.status === 'Assigned' && task.volunteerId === me.id)) throw new Error('You can only start your own assigned task.')
          if (action === 'complete' && !(task.status === 'In progress' && task.volunteerId === me.id)) throw new Error('Start the task before completing it.')
          if (action === 'cancel' && !(task.patientId === me.id && ['Available', 'Assigned'].includes(task.status))) throw new Error('This task cannot be cancelled now.')
          if (action === 'update' && !(task.volunteerId === me.id && ['Assigned', 'In progress'].includes(task.status))) throw new Error('You can only update your own active task.')
          const changes: Record<string, unknown> = { status: next[action], updatedAt: nowIso() }
          if (action === 'accept') { changes.volunteerId = me.id; changes.volunteerName = me.name }
          if (note) changes.progressNote = note
          tx.update(ref, changes)
        })
        return null
      } catch (error) { return message(error) }
    },
    resubmitApplication: async () => {
      if (!me) return
      const app = state.applications.find((item) => item.userId === me.id)
      if (app?.status !== 'Correction requested') return
      await updateDoc(doc(db, 'applications', app.id), { status: 'Pending review', adminNote: '' })
    },
    reviewApplication: async (id, status, note) => {
      if (!me || me.role !== 'admin') throw new Error('Only an admin can review doctor applications.')
      const app = state.applications.find((item) => item.id === id)
      if (!app) throw new Error('Doctor application not found.')
      const batch = writeBatch(db)
      batch.update(doc(db, 'applications', id), { status, adminNote: note })
      if (status === 'Approved' && app.userId) {
        const providerId = uid('provider')
        const provider: Provider & { ownerUid: string } = {
          id: providerId, ownerUid: app.userId, kind: 'doctor', name: app.name, specialty: app.specialty,
          area: app.area, modes: ['online', 'offline'], rating: 0, experience: app.experience,
          verified: true, about: 'Profile submitted for manual review.', slots: ['10:00', '11:00', '15:00', '16:00'], availableDays: [1, 2, 3, 4, 5],
        }
        batch.set(doc(db, 'providers', providerId), provider)
        batch.update(doc(db, 'users', app.userId), { providerId })
      }
      if (status === 'Suspended' && app.userId) {
        const owner = state.users.find((user) => user.id === app.userId)
        if (owner?.providerId) batch.update(doc(db, 'providers', owner.providerId), { suspended: true })
      }
      const log: AuditLog = { id: uid('log'), actor: me.name, action: `Doctor application ${status}`, target: `${app.name} (${id})`, at: nowIso() }
      batch.set(doc(db, 'auditLogs', log.id), log)
      await batch.commit()
    },
    setProviderSuspended: async (id, suspended) => { await updateDoc(doc(db, 'providers', id), { suspended }) },
    markNoticesRead: async () => {
      const batch = writeBatch(db)
      state.notices.filter((notice) => notice.userId === me?.id && !notice.read).forEach((notice) => batch.update(doc(db, 'notices', notice.id), { read: true }))
      await batch.commit()
    },
    registerDonor: async (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient before registering as a donor.')
      if (state.donors.some((donor) => donor.ownerUid === me.id)) throw new Error('You are already registered as a donor.')
      const id = me.id
      const donor: Donor = { id, ownerUid: me.id, alias: 'Community donor', group: values.group, area: values.area, available: true, consent: true }
      await setDoc(doc(db, 'donors', id), donor)
    },
    setDonorAvailability: async (available) => {
      if (!me) throw new Error('Sign in before changing donor availability.')
      const donor = state.donors.find((item) => item.ownerUid === me.id)
      if (!donor) throw new Error('Register as a donor first.')
      await updateDoc(doc(db, 'donors', donor.id), { available })
    },
    setDoctorAvailability: async (slots, availableDays) => {
      if (!me?.providerId || me.role !== 'doctor') throw new Error('A verified doctor profile is required to edit availability.')
      await updateDoc(doc(db, 'providers', me.providerId), { slots, availableDays })
    },
    submitRating: async (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to leave a rating.')
      const doctor = values.targetType === 'doctor'
      const experienceId = doctor ? values.appointmentId : values.taskId
      const experience = doctor ? state.appointments.find((a) => a.id === experienceId) : state.tasks.find((t) => t.id === experienceId)
      if (!experience || experience.patientId !== me.id || experience.status !== 'Completed') throw new Error('Ratings are available after a completed appointment or task.')
      const targetId = doctor ? (experience as Appointment).providerId : (experience as Task).volunteerId
      if (!targetId) throw new Error('There is no assigned provider to rate.')
      const id = `${values.targetType}_${experienceId}`
      if (state.ratings.some((rating) => rating.id === id)) throw new Error('You already rated this experience.')
      const rating: Rating = {
        id, targetType: values.targetType, targetId,
        ...(doctor ? { appointmentId: experienceId } : { taskId: experienceId }),
        patientId: me.id, reviewerName: me.name, rating: values.rating, comment: values.comment.trim(), createdAt: nowIso(),
      }
      await setDoc(doc(db, 'ratings', id), rating)
    },
    downloadLicense: async (applicationId) => {
      if (me?.role !== 'admin') throw new Error('Only admins can view license documents.')
      const application = state.applications.find((item) => item.id === applicationId)
      if (!application?.licensePath || !application.licenseFileName) throw new Error('This application has no uploaded license document.')
      const bytes = await getBytes(storageRef(storage, application.licensePath), 10 * 1024 * 1024)
      const ext = application.licenseFileName.toLowerCase().split('.').pop()
      const mime = ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : 'image/jpeg'
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
      const link = document.createElement('a')
      link.href = url
      link.download = application.licenseFileName
      link.click()
      URL.revokeObjectURL(url)
    },
    bookTransport: async (values: Omit<TransportRequest, 'id' | 'patientId' | 'patientName' | 'hospitalName' | 'status' | 'createdAt'>) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to request transport.')
      const hospital = [...state.providers, ...seedProviders].find((p) => p.id === values.hospitalId && p.kind === 'hospital')
      if (!hospital) throw new Error('Choose a hospital from the directory.')
      const ride: Omit<TransportRequest, 'id'> = { ...values, hospitalName: hospital.name, patientId: me.id, patientName: me.name, status: 'Requested', createdAt: nowIso() }
      await addDoc(collection(db, 'rides'), ride)
    },
    setTransportStatus: async (id, status) => { await updateDoc(doc(db, 'rides', id), { status }) },
    matchDonors,
  }

  const value = useMemo(() => store, [store])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
