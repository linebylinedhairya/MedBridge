import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  addDoc, collection, doc, getDoc, onSnapshot, query, runTransaction, setDoc, updateDoc, where, writeBatch,
  type DocumentData, type Query, type Unsubscribe,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { getBytes, getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage'
import type {
  Appointment, ApptStatus, AssistRequest, AssistStatus, AuditLog, DoctorApplication, DoctorChat, DoctorChatMessage, DoctorComplaint, DoctorComplaintStatus, Donor, Notice,
  Provider, Rating, Role, Task, TaskStatus, TransportRequest, User, VerifStatus, VolunteerProfile,
} from './types'
import { seedDonors, seedProviders } from './data'
import { AuthResult, Ctx, DB, Store, Toast } from './store'
import { firebaseAuth, firebaseStorage, firestore } from './firebase'

const nowIso = () => new Date().toISOString()
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`
const message = (e: unknown) => {
  const code = typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code) : ''
  if (code === 'storage/unknown') return 'Firebase Storage could not complete the upload. Ask the project owner to check the Storage bucket, app bucket setting, billing plan and deployed Storage rules.'
  if (code === 'storage/no-default-bucket' || code === 'storage/bucket-not-found') return 'The Firebase Storage bucket is missing or its name does not match the app configuration.'
  if (code === 'storage/quota-exceeded') return 'Firebase Storage is unavailable on the current billing plan or has exceeded its quota. Ask the project owner to check Firebase billing and Storage usage.'
  return e instanceof Error ? e.message : 'Something went wrong. Please try again.'
}
const notice = (id: string, userId: string, text: string, relatedType: NonNullable<Notice['relatedType']>, relatedId: string): Notice => ({ id, userId, text, at: nowIso(), read: false, relatedType, relatedId })
const emptyDB = (): DB => ({
  users: [], providers: [], donors: seedDonors, appointments: [], assists: [], tasks: [], applications: [], audit: [], notices: [], volunteers: [], ratings: [], doctorComplaints: [], rides: [], sessionId: null,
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
    const volunteersStop = records<VolunteerProfile>(collection(db, 'volunteers'), (items) => setState((current) => ({ ...current, volunteers: items })), fail('volunteer profiles'))
    return () => { providersStop(); volunteersStop() }
  }, [db, toast])

  useEffect(() => {
    const donorsQuery = me?.role === 'admin' ? collection(db, 'donorApplications') : query(collection(db, 'donors'), where('verificationStatus', '==', 'Approved'))
    const donorStop = records<Donor>(donorsQuery, (items) => setState((current) => ({ ...current, donors: items })), (error) => toast('error', `Could not load donors: ${message(error)}`))
    if (me?.role !== 'patient') return donorStop
    const ownStop = onSnapshot(doc(db, 'donorApplications', me.id), (snap) => setState((current) => {
      const publicDonors = current.donors.filter((donor) => donor.ownerUid !== me.id)
      if (!snap.exists()) return { ...current, donors: publicDonors }
      const application = { ...snap.data(), id: snap.id } as Donor
      return { ...current, donors: application.verificationStatus === 'Approved' ? current.donors : [...publicDonors, application] }
    }), (error) => toast('error', `Could not load your donor application: ${message(error)}`))
    return () => { donorStop(); ownStop() }
  }, [db, me, toast])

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
      listen<DoctorComplaint>('doctor complaints', collection(db, 'doctorComplaints'), 'doctorComplaints')
    } else {
      setState((current) => ({ ...current, users: [me] }))
      if (me.role === 'patient') {
        listen<Appointment>('appointments', query(collection(db, 'appointments'), where('patientId', '==', me.id)), 'appointments')
        listen<AssistRequest>('medical requests', query(collection(db, 'assists'), where('patientId', '==', me.id)), 'assists')
        listen<TransportRequest>('transport requests', query(collection(db, 'rides'), where('patientId', '==', me.id)), 'rides')
        listen<DoctorComplaint>('doctor complaints', query(collection(db, 'doctorComplaints'), where('patientId', '==', me.id)), 'doctorComplaints')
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
    .filter((donor) => donor.group === group && donor.available && donor.consent && donor.verificationStatus === 'Approved')
    .sort((a, b) => Number(b.area === area) - Number(a.area === area)), [state.donors])

  const store: Store = {
    ...state,
    mode: 'firebase', firebaseAvailable: true, ready, me, myApplication, toasts, toast, dismissToast, switchMode,
    sendPasswordReset: async (email) => { await sendPasswordResetEmail(auth, email.trim()) },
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
          const volunteer: VolunteerProfile = { id: profile.id, name: profile.name, area: values.area, about: values.about || 'MedBridge community volunteer.', rating: 0, reviewCount: 0, available: true }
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
      if (!provider || !provider.verified || provider.suspended || provider.available === false) return 'This provider is not available for booking.'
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
          const noticeId = uid('notice')
          tx.set(doc(db, 'notices', noticeId), notice(noticeId, me.id, `Your appointment request with ${provider.name} for ${values.date} at ${values.slot} was submitted.`, 'appointment', id))
        })
        return null
      } catch (error) { return message(error) }
    },
    setAppointmentStatus: async (id, status, patch) => {
      const appointment = state.appointments.find((item) => item.id === id)
      if (!appointment) throw new Error('Appointment not found.')
      const batch = writeBatch(db)
      batch.update(doc(db, 'appointments', id), { status, ...patch })
      const noticeId = uid('notice')
      batch.set(doc(db, 'notices', noticeId), notice(noticeId, appointment.patientId, `Your appointment with ${appointment.providerName} is now ${status}.`, 'appointment', id))
      await batch.commit()
    },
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
    setAssistStatus: async (id, status) => {
      const request = state.assists.find((item) => item.id === id)
      if (!request) throw new Error('Request not found.')
      const batch = writeBatch(db)
      batch.update(doc(db, 'assists', id), { status })
      const noticeId = uid('notice')
      batch.set(doc(db, 'notices', noticeId), notice(noticeId, request.patientId, `Your ${request.type} request status changed to ${status}.`, 'request', id))
      await batch.commit()
    },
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
          const noticeId = uid('notice')
          const messageText = action === 'update' ? `Volunteer update on your ${task.category.toLowerCase()} request: ${note ?? 'Progress updated.'}` : `Your ${task.category.toLowerCase()} request is now ${next[action]}.`
          tx.set(doc(db, 'notices', noticeId), notice(noticeId, task.patientId, messageText, 'task', id))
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
      if (app.userId) { const noticeId = uid('notice'); batch.set(doc(db, 'notices', noticeId), notice(noticeId, app.userId, `Your doctor application status is ${status}.${note ? ` Reviewer note: ${note}` : ''}`, 'application', id)) }
      if (status === 'Approved' && app.userId) {
        const providerId = uid('provider')
        const provider: Provider & { ownerUid: string } = {
          id: providerId, ownerUid: app.userId, kind: 'doctor', name: app.name, specialty: app.specialty,
          area: app.area, modes: ['online', 'offline'], rating: 0, experience: app.experience,
          verified: true, about: 'Profile submitted for manual review.', slots: ['10:00', '11:00', '15:00', '16:00'], availableDays: [1, 2, 3, 4, 5],
          ...(state.users.find((user) => user.id === app.userId)?.photoURL ? { photoURL: state.users.find((user) => user.id === app.userId)?.photoURL } : {}),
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
    setProviderSuspended: async (id, suspended, reason) => {
      if (me?.role !== 'admin') throw new Error('Only admins can suspend or reinstate providers.')
      const provider = state.providers.find((item) => item.id === id)
      if (!provider) throw new Error('Provider not found.')
      if (suspended && (reason?.trim().length ?? 0) < 10) throw new Error('Add a patient-facing explanation of at least 10 characters.')
      const active = suspended ? state.appointments.filter((appointment) => appointment.providerId === id && appointment.date >= new Date().toISOString().slice(0, 10) && ['Requested', 'Confirmed', 'Rescheduled'].includes(appointment.status)) : []
      const batch = writeBatch(db)
      batch.update(doc(db, 'providers', id), { suspended, suspensionReason: suspended ? reason?.trim() : '' })
      for (const appointment of active) {
        batch.update(doc(db, 'appointments', appointment.id), { status: 'Disrupted', disruptedFromProviderId: id, disruptedFromProviderName: provider.name, disruptionReason: reason?.trim() })
        const noticeId = uid('notice')
        batch.set(doc(db, 'notices', noticeId), notice(noticeId, appointment.patientId, `Your appointment with ${provider.name} was disrupted. ${reason?.trim()}`, 'appointment', appointment.id))
      }
      const log: AuditLog = { id: uid('log'), actor: me.name, action: suspended ? `Provider suspended: ${reason?.trim()}` : 'Provider reinstated', target: id, at: nowIso() }
      batch.set(doc(db, 'auditLogs', log.id), log)
      await batch.commit()
    },
    createDoctorComplaint: async (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to report a concern.')
      const provider = state.providers.find((item) => item.id === values.providerId && item.kind === 'doctor')
      if (!provider) throw new Error('Doctor not found.')
      if (values.appointmentId && !state.appointments.some((appointment) => appointment.id === values.appointmentId && appointment.patientId === me.id && appointment.providerId === provider.id)) throw new Error('Select one of your appointments with this doctor.')
      await addDoc(collection(db, 'doctorComplaints'), { ...values, patientId: me.id, patientName: me.name, status: 'Pending review', createdAt: nowIso() })
    },
    reviewDoctorComplaint: async (id, status, noteText) => {
      if (!me || me.role !== 'admin') throw new Error('Only admins can review doctor complaints.')
      const complaint = state.doctorComplaints.find((item) => item.id === id)
      if (!complaint) throw new Error('Complaint not found.')
      if (status === 'Dismissed' && noteText.trim().length < 5) throw new Error('Add a short explanation before dismissing a complaint.')
      const batch = writeBatch(db)
      batch.update(doc(db, 'doctorComplaints', id), { status, adminNote: noteText.trim() })
      const noticeId = uid('notice')
      batch.set(doc(db, 'notices', noticeId), notice(noticeId, complaint.patientId, `Your report about ${complaint.providerName} is now ${status}.${noteText.trim() ? ` Admin note: ${noteText.trim()}` : ''}`, 'doctorComplaint', id))
      const log: AuditLog = { id: uid('log'), actor: me.name, action: `Doctor complaint ${status.toLowerCase()}`, target: id, at: nowIso() }
      batch.set(doc(db, 'auditLogs', log.id), log)
      await batch.commit()
    },
    markNoticesRead: async () => {
      const batch = writeBatch(db)
      state.notices.filter((notice) => notice.userId === me?.id && !notice.read).forEach((notice) => batch.update(doc(db, 'notices', notice.id), { read: true }))
      await batch.commit()
    },
    registerDonor: async (values) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient before registering as a donor.')
      const existing = state.donors.find((donor) => donor.ownerUid === me.id)
      if (existing && existing.verificationStatus !== 'Rejected') throw new Error('You already have a donor application in review or approved.')
      if (values.proofFile.size > 10 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(values.proofFile.type)) throw new Error('Upload a PDF, JPG or PNG smaller than 10 MB.')
      const id = me.id
      const proofPath = `donor-proof/${me.id}/${crypto.randomUUID()}-${values.proofFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      await uploadBytes(storageRef(storage, proofPath), values.proofFile, { contentType: values.proofFile.type })
      const donor: Donor = { id, ownerUid: me.id, alias: existing?.alias ?? 'Community donor', group: values.group, area: values.area, available: false, consent: true, verificationStatus: 'Pending review', bloodBankName: values.bloodBankName.trim(), bloodBankRegistration: values.bloodBankRegistration.trim(), bloodBankPhone: values.bloodBankPhone.trim(), proofPath, proofFileName: values.proofFile.name, submittedAt: nowIso() }
      await setDoc(doc(db, 'donorApplications', id), donor)
    },
    reviewDonor: async (id, status, note) => {
      if (me?.role !== 'admin') throw new Error('Only an admin can review donor applications.')
      const donor = state.donors.find((item) => item.id === id)
      if (!donor) throw new Error('Donor application not found.')
      const batch = writeBatch(db)
      batch.update(doc(db, 'donorApplications', id), { verificationStatus: status, available: status === 'Approved', reviewNote: note })
      const noticeId = uid('notice')
      batch.set(doc(db, 'notices', noticeId), notice(noticeId, donor.ownerUid ?? id, `Your donor application was ${status.toLowerCase()}.${note ? ` Reviewer note: ${note}` : ''}`, 'donor', id))
      if (status === 'Approved') batch.set(doc(db, 'donors', id), { id, ownerUid: donor.ownerUid, alias: donor.alias, group: donor.group, area: donor.area, available: true, consent: donor.consent, verificationStatus: 'Approved' })
      else batch.delete(doc(db, 'donors', id))
      const log: AuditLog = { id: uid('log'), actor: me.name, action: `Blood donor ${status.toLowerCase()}`, target: `${donor.alias} (${id})`, at: nowIso() }
      batch.set(doc(db, 'auditLogs', log.id), log)
      await batch.commit()
    },
    downloadDonorProof: async (donorId) => {
      if (me?.role !== 'admin') throw new Error('Only admins can view donor proof documents.')
      const donor = state.donors.find((item) => item.id === donorId)
      if (!donor?.proofPath || !donor.proofFileName) throw new Error('This sample application has no uploaded document.')
      const bytes = await getBytes(storageRef(storage, donor.proofPath), 10 * 1024 * 1024)
      const ext = donor.proofFileName.toLowerCase().split('.').pop()
      const mime = ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : 'image/jpeg'
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
      const link = document.createElement('a'); link.href = url; link.download = donor.proofFileName; link.click(); URL.revokeObjectURL(url)
    },
    setDonorAvailability: async (available) => {
      if (!me) throw new Error('Sign in before changing donor availability.')
      const donor = state.donors.find((item) => item.ownerUid === me.id)
      if (!donor) throw new Error('Register as a donor first.')
      if (donor.verificationStatus !== 'Approved') throw new Error('Donor availability can be changed after admin approval.')
      await updateDoc(doc(db, 'donors', donor.id), { available })
    },
    setDoctorAvailability: async (slots, availableDays) => {
      if (!me?.providerId || me.role !== 'doctor') throw new Error('A verified doctor profile is required to edit availability.')
      await updateDoc(doc(db, 'providers', me.providerId), { slots, availableDays })
    },
    setDoctorPhoto: async (file) => {
      if (!me || me.role !== 'doctor' || auth.currentUser?.uid !== me.id) throw new Error('Sign in with your doctor account to update your photo.')
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.')
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image no larger than 5 MB.')
      const photoRef = storageRef(storage, `doctor-profile-photos/${me.id}/profile`)
      await uploadBytes(photoRef, file, { contentType: file.type })
      const photoURL = await getDownloadURL(photoRef)
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', me.id), { photoURL })
      if (me.providerId) batch.update(doc(db, 'providers', me.providerId), { photoURL })
      await batch.commit()
    },
    startDoctorChat: async (providerId) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in with a patient account to message a doctor.')
      const provider = state.providers.find((item) => item.id === providerId && item.kind === 'doctor')
      if (!provider?.ownerUid || !provider.verified || provider.suspended) throw new Error('This doctor is not available for private chat.')
      const doctorUid = provider.ownerUid
      if (doctorUid === me.id) throw new Error('You cannot start a chat with your own account.')
      const chatId = `patient_${me.id}_doctor_${doctorUid}`
      const chatRef = doc(db, 'doctorChats', chatId)
      const createdAt = nowIso()
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(chatRef)
        if (snap.exists()) {
          const existing = snap.data() as DoctorChat
          if (existing.patientId !== me.id || existing.doctorId !== doctorUid) throw new Error('This conversation could not be opened.')
          return
        }
        const conversation: DoctorChat = {
          id: chatId, participantIds: [me.id, doctorUid], patientId: me.id, patientName: me.name,
          doctorId: doctorUid, doctorName: provider.name, providerId: provider.id, providerName: provider.name,
          createdAt, updatedAt: createdAt,
        }
        transaction.set(chatRef, conversation)
      })
      return chatId
    },
    sendDoctorMessage: async (chatId, body) => {
      if (!me || !['patient', 'doctor'].includes(me.role)) throw new Error('Sign in to send a private message.')
      const text = body.trim()
      if (!text || text.length > 4000) throw new Error('Messages must be between 1 and 4,000 characters.')
      const chatRef = doc(db, 'doctorChats', chatId)
      const snap = await getDoc(chatRef)
      if (!snap.exists()) throw new Error('Conversation not found.')
      const chat = snap.data() as DoctorChat
      if (!chat.participantIds?.includes(me.id)) throw new Error('You do not have access to this conversation.')
      const createdAt = nowIso()
      const messageRef = doc(collection(db, 'doctorChats', chatId, 'messages'))
      const batch = writeBatch(db)
      const item: Omit<DoctorChatMessage, 'id'> = { senderId: me.id, senderName: me.name, body: text, createdAt }
      batch.set(messageRef, item)
      batch.update(chatRef, { updatedAt: createdAt })
      await batch.commit()
    },
    setDoctorOnline: async (available) => {
      if (!me?.providerId || me.role !== 'doctor') throw new Error('A verified doctor profile is required.')
      const providerRef = doc(db, 'providers', me.providerId)
      const active = state.appointments.filter((a) => a.providerId === me.providerId && a.date >= new Date().toISOString().slice(0, 10) && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))
      const batch = writeBatch(db)
      batch.update(providerRef, { available })
      if (!available) active.forEach((a) => {
        batch.update(doc(db, 'appointments', a.id), { status: 'Disrupted', disruptedFromProviderId: a.providerId, disruptedFromProviderName: a.providerName })
        const noticeId = uid('notice')
        batch.set(doc(db, 'notices', noticeId), notice(noticeId, a.patientId, `Your appointment with ${a.providerName} is disrupted because the doctor is unavailable. Please choose another provider or slot.`, 'appointment', a.id))
      })
      await batch.commit()
      return available ? 0 : active.length
    },
    rescheduleAppointment: async (id, providerId, date, slot) => {
      if (!me || me.role !== 'patient') throw new Error('Sign in as a patient to reschedule.')
      const current = state.appointments.find((a) => a.id === id && a.patientId === me.id)
      const provider = state.providers.find((p) => p.id === providerId && p.kind === 'doctor' && p.verified && !p.suspended && p.available !== false)
      if (!current || current.status !== 'Disrupted') throw new Error('This appointment is no longer awaiting a replacement.')
      if (!provider || !provider.slots.includes(slot)) throw new Error('Choose an available verified doctor and one of their slots.')
      const newId = `${providerId}_${date}_${slot.replace(':', '-')}`
      if (newId === id) throw new Error('Choose a different doctor or time slot.')
      if (provider.availableDays && !provider.availableDays.includes(new Date(`${date}T12:00:00`).getDay())) throw new Error('That doctor is not available on the selected weekday.')
      await runTransaction(db, async (tx) => {
        const oldRef = doc(db, 'appointments', id); const newRef = doc(db, 'appointments', newId)
        const [oldSnap, newSnap] = await Promise.all([tx.get(oldRef), tx.get(newRef)])
        if (!oldSnap.exists() || oldSnap.data().patientId !== me.id || oldSnap.data().status !== 'Disrupted') throw new Error('This appointment has already changed.')
        if (newSnap.exists()) throw new Error('That slot was just taken. Choose another.')
        tx.delete(oldRef)
        tx.set(newRef, { ...oldSnap.data(), id: newId, providerId, providerName: provider.name, date, slot, status: 'Rescheduled' })
        const noticeId = uid('notice')
        tx.set(doc(db, 'notices', noticeId), notice(noticeId, me.id, `Your replacement appointment is booked with ${provider.name} on ${date} at ${slot}.`, 'appointment', newId))
      })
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
