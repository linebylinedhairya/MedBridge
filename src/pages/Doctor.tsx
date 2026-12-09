import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, CalendarDays, Hourglass, MapPinned, Video, Star, ImagePlus, UserRound } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Appointment } from '../lib/types'
import { Button, Card, Empty, Field, inputCls, Modal, PageHeader, StatusChip, Timeline } from '../components/ui'

function useVerification() {
  const { me, myApplication } = useStore()
  // Seeded demo doctor has an approved listing but no application record.
  const status = myApplication?.status ?? (me?.providerId ? 'Approved' : 'Submitted')
  return { status, app: myApplication, approved: status === 'Approved' && !!me?.providerId }
}

function DoctorPhotoCard({ photoURL, name }: { photoURL?: string; name: string }) {
  const { setDoctorPhoto, toast, mode } = useStore()
  const [saving, setSaving] = useState(false)
  return <Card className="mb-6">
    <h2 className="font-bold text-navy">Doctor profile photo</h2>
    <p className="mt-1 text-sm text-slate-600">Add a clear photo so patients can recognize you on your public profile.</p>
    {mode === 'firebase' ? <div className="mt-4 flex flex-wrap items-center gap-4">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ice text-med ring-1 ring-violet-100">
        {photoURL ? <img src={photoURL} alt={`${name} profile`} className="h-full w-full object-cover" /> : <UserRound size={34} aria-hidden />}
      </div>
      <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:border-med ${saving ? 'pointer-events-none opacity-60' : ''}`}>
        <ImagePlus size={17} />{saving ? 'Uploading photo…' : photoURL ? 'Change photo' : 'Upload photo'}
        <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={saving} onChange={async (event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (!file) return
          setSaving(true)
          try { await setDoctorPhoto(file); toast('success', 'Your profile photo is updated.') }
          catch (error) { toast('error', error instanceof Error ? error.message : 'Could not upload your photo.') }
          finally { setSaving(false) }
        }} />
      </label>
      <span className="text-xs text-slate-500">JPG, PNG or WebP · up to 5 MB</span>
    </div> : <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Sign in with a Firebase doctor account to upload a public profile photo.</p>}
  </Card>
}

export function DoctorDashboard() {
  const { me, appointments, providers, setAppointmentStatus, toast } = useStore()
  const { ratings, setDoctorAvailability, setDoctorOnline } = useStore()
  const { status, approved } = useVerification()
  const [resched, setResched] = useState<Appointment | null>(null)
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const [hours, setHours] = useState('')
  const [availableDays, setAvailableDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [savingHours, setSavingHours] = useState(false)
  const provider = providers.find((p) => p.id === me?.providerId)
  const feedback = ratings.filter((r) => r.targetType === 'doctor' && r.targetId === provider?.id)

  useEffect(() => { if (provider) { setHours(provider.slots.join(', ')); setAvailableDays(provider.availableDays ?? [0, 1, 2, 3, 4, 5, 6]) } }, [provider?.id, provider?.slots.join(','), provider?.availableDays?.join(',')])

  if (!approved || provider?.suspended) {
    return (
      <div>
        <PageHeader title="Appointment requests" />
        <DoctorPhotoCard photoURL={provider?.photoURL ?? me?.photoURL} name={provider?.name ?? me?.name ?? 'Doctor'} />
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">Private patient chats</h2><p className="mt-1 text-sm text-slate-600">Open conversations started by patients.</p></div><Link to="/messages"><Button variant="secondary">Open patient chats</Button></Link></Card>
        <Empty icon={Hourglass} title={status === 'Suspended' || provider?.suspended ? 'Your listing is suspended' : 'Your account is not verified yet'}
          text="Only approved doctors appear in the directory and receive booking requests. Check your verification status."
          action={<Link to="/doctor/verification"><Button>View verification status</Button></Link>} />
      </div>
    )
  }
  const mine = appointments.filter((a) => a.providerId === me?.providerId)
  const affectedCount = mine.filter((a) => a.date >= new Date().toISOString().slice(0, 10) && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status)).length
  const act = async (a: Appointment, s: Appointment['status']) => { try { await setAppointmentStatus(a.id, s); toast('success', `Appointment marked ${s}.`) } catch { toast('error', 'Could not update this appointment.') } }
  const saveHours = async () => {
    const slots = [...new Set(hours.split(',').map((x) => x.trim()).filter(Boolean))]
    if (!slots.length || slots.some((x) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(x)) || !availableDays.length) return toast('error', 'Enter times as HH:MM and select at least one day.')
    setSavingHours(true)
    try { await setDoctorAvailability(slots, availableDays); toast('success', 'Your public hours and slots are updated.') }
    catch { toast('error', 'Could not save availability.') }
    finally { setSavingHours(false) }
  }
  return (
    <div>
      <PageHeader title="Appointment requests" subtitle="Updates here are shown to the patient immediately." action={<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800"><BadgeCheck size={18} />Verified</span>} />
      <DoctorPhotoCard photoURL={provider?.photoURL ?? me?.photoURL} name={provider?.name ?? me?.name ?? 'Doctor'} />
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">Private patient chats</h2><p className="mt-1 text-sm text-slate-600">Reply to patients who started a private conversation with you.</p></div><Link to="/messages"><Button variant="secondary">Open patient chats</Button></Link></Card>
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">Clinic availability</h2><p className="mt-1 text-sm text-slate-600">{provider?.available === false ? 'Patients cannot book while you are marked unavailable.' : 'Mark yourself unavailable if you cannot attend. Affected patients will see the disruption and can rebook.'}</p></div><Button variant={provider?.available === false ? 'secondary' : 'danger'} onClick={async () => { try { const count = await setDoctorOnline(provider?.available === false); toast('success', provider?.available === false ? 'You are marked available for new bookings.' : `You are unavailable. ${count} active appointment${count === 1 ? '' : 's'} marked disrupted.`) } catch (e) { toast('error', e instanceof Error ? e.message : 'Could not update availability.') } }}>{provider?.available === false ? 'Mark available' : `Mark unavailable${affectedCount ? ` · ${affectedCount} affected` : ''}`}</Button></div>
      </Card>
      <Card className="mb-6">
        <h2 className="font-bold text-navy">Public clinic hours</h2><p className="mt-1 text-sm text-slate-600">Patients can see these weekdays and book one of your time slots.</p>
        <div className="mt-3 flex flex-wrap gap-2">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, day) => <button key={label} type="button" aria-pressed={availableDays.includes(day)} onClick={() => setAvailableDays((v) => v.includes(day) ? v.filter((d) => d !== day) : [...v, day].sort())} className={`rounded-full border px-3 py-2 text-sm font-semibold ${availableDays.includes(day) ? 'border-med bg-ice text-navy' : 'border-slate-300 text-slate-500'}`}>{label}</button>)}</div>
        <Field label="Appointment times" required hint="Comma-separated, 24-hour time (example: 09:00, 10:30, 14:00)"><input className={`${inputCls} mt-1`} value={hours} onChange={(e) => setHours(e.target.value)} placeholder="09:00, 10:30, 14:00" /></Field>
        <Button className="mt-3" loading={savingHours} onClick={() => void saveHours()}>Save public hours</Button>
      </Card>
      <Card className="mb-6">
        <h2 className="font-bold text-navy">Patient feedback</h2>
        {feedback.length === 0 ? <p className="mt-2 text-sm text-slate-600">Ratings from completed appointments will appear here.</p> : <div className="mt-3 space-y-3">{feedback.map((r) => <div key={r.id} className="border-t border-slate-100 pt-3"><p className="font-semibold text-navy">{r.reviewerName} · <Star size={14} className="inline text-amber-500" /> {r.rating}/5</p><p className="text-sm text-slate-600">{r.comment}</p></div>)}</div>}
      </Card>
      {mine.length === 0 ? <Empty icon={CalendarDays} title="No appointment requests yet" text="Patients' requests will appear here." /> : (
        <div className="space-y-4">
          {mine.map((a) => {
            const open = ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status)
            return (
              <Card key={a.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-navy">{a.patientName}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1"><CalendarDays size={16} />{a.date} · {a.slot}</span>
                      <span className="inline-flex items-center gap-1">{a.mode === 'online' ? <Video size={16} /> : <MapPinned size={16} />}{a.mode === 'online' ? 'Online' : 'In person'}</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-500">Reason: {a.reason}</p>
                  </div>
                  <StatusChip status={a.status} />
                </div>
                {open && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {a.status === 'Requested' && <Button size="sm" onClick={() => act(a, 'Confirmed')}>Confirm</Button>}
                    <Button size="sm" variant="secondary" onClick={() => { setResched(a); setDate(a.date); setSlot('') }}>Reschedule</Button>
                    {a.status !== 'Requested' && <Button size="sm" variant="secondary" onClick={() => act(a, 'Completed')}>Mark completed</Button>}
                    {a.status !== 'Requested' && <Button size="sm" variant="secondary" onClick={() => act(a, 'No-show')}>No-show</Button>}
                    <Button size="sm" variant="danger" onClick={() => act(a, 'Cancelled')}>Decline / cancel</Button>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
      <Modal open={!!resched} title="Reschedule appointment" onClose={() => setResched(null)}>
        <div className="space-y-3">
          <Field label="New date" required><input type="date" className={inputCls} value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="New time" required><select className={inputCls} value={slot} onChange={(e) => setSlot(e.target.value)}><option value="">Select</option>{provider?.slots.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setResched(null)}>Close</Button>
            <Button disabled={!date || !slot} onClick={async () => { if (!resched) return; try { await setAppointmentStatus(resched.id, 'Rescheduled', { date, slot }); setResched(null); toast('success', 'Appointment rescheduled. The patient was notified.') } catch { toast('error', 'Could not reschedule appointment.') } }}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function DoctorVerification() {
  const { me, resubmitApplication, toast } = useStore()
  const { status, app } = useVerification()
  const steps = ['Submitted', 'Pending review', 'Under review', 'Approved']
  const bad = ['Rejected', 'Suspended', 'Correction requested'].includes(status)
  const cur = bad ? 2 : steps.indexOf(status === 'Approved' ? 'Approved' : status)
  return (
    <div className="max-w-2xl">
      <PageHeader title="Verification" subtitle="Doctors are verified manually by a MedBridge admin. You cannot approve yourself." />
      <Card>
        <div className="flex items-center justify-between gap-2"><h2 className="font-bold text-navy">{app?.name ?? me?.name}</h2><StatusChip status={status} /></div>
        {app && <p className="mt-1 text-sm text-slate-600">{app.specialty} · {app.area} · Reg. no. {app.regNo}</p>}
        <div className="mt-5"><Timeline steps={bad ? ['Submitted', 'Pending review', status] : steps} current={bad ? 2 : Math.max(cur, 0) === 3 ? 4 : Math.max(cur, 0)} failed={bad && status !== 'Correction requested'} /></div>
        {app?.adminNote && <p className="mt-4 rounded-lg bg-ice p-3 text-sm text-slate-700"><strong>Reviewer note:</strong> {app.adminNote}</p>}
        {status === 'Approved' && <p className="mt-4 text-sm text-emerald-800">You are verified. Patients can find you and send booking requests.</p>}
        {status === 'Rejected' && <p className="mt-4 text-sm text-red-800">Your application was rejected. Contact support in the full version to appeal.</p>}
        {status === 'Suspended' && <p className="mt-4 text-sm text-red-800">Your listing is suspended and hidden from patients.</p>}
        {status === 'Correction requested' && <div className="mt-4"><Button onClick={async () => { try { await resubmitApplication('Corrections made'); toast('success', 'Application resubmitted for review.') } catch { toast('error', 'Could not resubmit application.') } }}>Resubmit application</Button></div>}
        {['Pending review', 'Submitted', 'Under review'].includes(status) && <p className="mt-4 text-sm text-slate-600">Your application is waiting for manual review. Credential documents are stored privately and visible only to reviewers in the full version.</p>}
      </Card>
    </div>
  )
}
