import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, Phone, Star, Video, MapPinned, Siren } from 'lucide-react'
import { useStore } from '../lib/store'
import { Button, Card, Chip, Empty, Field, inputCls, Modal } from '../components/ui'
import type { Mode } from '../lib/types'
import { ADMIN_CONTACT_EMAIL } from '../lib/contact'

const dates = () => Array.from({ length: 5 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() + i + 1)
  return { iso: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) }
})

export default function DoctorProfile() {
  const { id } = useParams()
  const { providers, appointments, me, bookAppointment, createDoctorComplaint, startDoctorChat, toast, ratings, mode: appMode } = useStore()
  const nav = useNavigate()
  const p = providers.find((x) => x.id === id)
  const reviews = ratings.filter((r) => r.targetType === 'doctor' && r.targetId === id)
  const currentRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : p?.rating ?? 0
  const allDays = useMemo(dates, [])
  const days = p ? allDays.filter((day) => !p.availableDays || p.availableDays.includes(new Date(`${day.iso}T12:00:00`).getDay())) : allDays
  const [mode, setMode] = useState<Mode | ''>('')
  const [date, setDate] = useState(days[0]?.iso ?? '')
  const [slot, setSlot] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [chatBusy, setChatBusy] = useState(false)
  const [chatError, setChatError] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportCategory, setReportCategory] = useState('Appointment concern')
  const [reportDetails, setReportDetails] = useState('')
  const [reportAppointment, setReportAppointment] = useState('')
  const [reportError, setReportError] = useState('')
  const [reportBusy, setReportBusy] = useState(false)
  useEffect(() => { if (days[0] && !days.some((day) => day.iso === date)) setDate(days[0].iso) }, [p?.id, p?.availableDays?.join(','), date])

  if (!p) return <Empty icon={Siren} title="Provider not found" action={<Link to="/explore"><Button variant="secondary">Back to directory</Button></Link>} />
  if (p.suspended) return <div className="mx-auto max-w-2xl"><Card className="border-red-200"><h1 className="text-xl font-bold text-navy">Provider suspended</h1><p className="mt-2 text-sm text-slate-700">{p.suspensionReason || 'This provider is temporarily unavailable while the administrator reviews the listing.'}</p><p className="mt-3 text-sm text-slate-600">Questions? Contact the MedBridge administrator at <a className="font-semibold text-med underline" href={`mailto:${ADMIN_CONTACT_EMAIL}`}>{ADMIN_CONTACT_EMAIL}</a>.</p><Link className="mt-4 inline-flex" to="/explore"><Button variant="secondary">Back to directory</Button></Link></Card></div>

  const myAppointments = appointments.filter((appointment) => appointment.patientId === me?.id && appointment.providerId === p.id)

  const sendComplaint = async (event: FormEvent) => {
    event.preventDefault()
    if (!me || me.role !== 'patient') { setReportError('Sign in with a patient account to report a concern.'); return }
    if (reportDetails.trim().length < 20) { setReportError('Please describe the concern in at least 20 characters.'); return }
    setReportError('')
    setReportBusy(true)
    try {
      await createDoctorComplaint({ providerId: p.id, providerName: p.name, category: reportCategory, details: reportDetails.trim(), ...(reportAppointment ? { appointmentId: reportAppointment } : {}) })
      setReportOpen(false); setReportDetails(''); setReportAppointment('')
      toast('success', 'Your private report was sent to the MedBridge admin team.')
    } catch (error) { setReportError(error instanceof Error ? error.message : 'Could not send your report.') }
    finally { setReportBusy(false) }
  }

  const openPrivateChat = async () => {
    setChatError('')
    setChatBusy(true)
    try { const chatId = await startDoctorChat(p.id); nav(`/messages/${chatId}`) }
    catch (error) { setChatError(error instanceof Error ? error.message : 'Could not open a private chat.') }
    finally { setChatBusy(false) }
  }

  const taken = (s: string) => appointments.some((a) => a.providerId === p.id && a.date === date && a.slot === s && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))
  const bookable = p.kind === 'doctor' && p.slots.length > 0 && p.available !== false
  const canBook = me?.role === 'patient'
  const effectiveMode = mode || (p.modes.length === 1 ? p.modes[0] : '')

  const submit = async () => {
    setErr('')
    if (!effectiveMode) return setErr('Choose online or in-person consultation.')
    if (!slot) return setErr('Choose a time slot.')
    if (reason.trim().length < 3) return setErr('Add a short reason for the visit (non-urgent).')
    setBusy(true)
    try {
      const e = await bookAppointment({ providerId: p.id, mode: effectiveMode, date, slot, reason: reason.trim() })
      if (e) return setErr(e)
      toast('success', 'Appointment requested. You can track it under Appointments.')
      nav('/appointments')
    } catch (error) { setErr(error instanceof Error ? error.message : 'Could not request appointment.') }
    finally { setBusy(false) }
  }

  return (
    <div>
      <Link to="/explore" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-med"><ArrowLeft size={18} />Back to directory</Link>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            {p.photoURL && <img src={p.photoURL} alt={`${p.name} profile`} className="mb-4 h-32 w-32 rounded-full object-cover ring-1 ring-violet-100" />}
            <h1 className="text-2xl font-bold text-navy">{p.name}</h1>
            {p.specialty && <p className="text-med">{p.specialty}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Chip tone="green" icon={BadgeCheck}>Verified by admin</Chip>
              {currentRating > 0 && <Chip tone="amber" icon={Star}>{currentRating.toFixed(1)} rating{reviews.length ? ` · ${reviews.length}` : ' · sample'}</Chip>}
              {p.modes.map((m) => <Chip key={m} tone="blue" icon={m === 'online' ? Video : MapPinned}>{m === 'online' ? 'Online' : 'In person'}</Chip>)}
            </div>
            <p className="mt-4 flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} />{p.area}, Pune</p>
            {p.experience ? <p className="mt-1 text-sm text-slate-600">{p.experience} years experience</p> : null}
            {p.kind === 'doctor' && <div className="mt-4 rounded-xl border border-violet-100 bg-violet-50 p-3"><p className="font-semibold text-navy">Private chat</p><p className="mt-1 text-xs text-slate-600">Only you and this doctor can open it in MedBridge. Messages are encrypted by Firebase in transit and at rest, but are not end-to-end encrypted.</p><div className="mt-3">{!me ? <Link to="/login" state={{ from: `/doctors/${p.id}` }}><Button variant="secondary">Sign in as a patient to message</Button></Link> : me.role !== 'patient' ? <p className="text-xs text-slate-600">Only patient accounts can start a private doctor chat.</p> : appMode !== 'firebase' ? <p className="text-xs text-slate-600">Sign in with a Firebase patient account to start a private chat.</p> : p.ownerUid && p.verified && !p.suspended ? <Button variant="secondary" loading={chatBusy} onClick={() => void openPrivateChat()}>Message doctor privately</Button> : <p className="text-xs text-slate-600">Private chat is not available for this provider account.</p>}</div>{chatError && <p role="alert" className="mt-2 text-xs text-red-700">{chatError}</p>}</div>}
            {p.kind === 'doctor' && <div className="mt-4 rounded-xl bg-ice p-3"><p className="font-semibold text-navy">Clinic hours</p><p className="mt-1 text-sm text-slate-700">{(p.availableDays ?? [0, 1, 2, 3, 4, 5, 6]).map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')}</p><p className="mt-1 text-sm text-slate-700">Available times: {p.slots.join(' · ')}</p></div>}
            <p className="mt-4 text-sm text-slate-700">{p.about}</p>
            {p.kind === 'doctor' && <div className="mt-4 border-t border-slate-100 pt-3">{me?.role === 'patient' ? <Button variant="secondary" onClick={() => setReportOpen(true)}>Report a concern about this doctor</Button> : !me ? <Link to="/login" state={{ from: `/doctors/${p.id}` }}><Button variant="secondary">Sign in as a patient to report a concern</Button></Link> : <p className="text-xs text-slate-500">Only patient accounts can submit doctor reports.</p>}</div>}
            {reviews.length > 0 && <div className="mt-4 border-t border-slate-100 pt-3"><p className="font-semibold text-navy">Patient reviews</p>{reviews.slice(0, 3).map((r) => <p key={r.id} className="mt-2 text-sm text-slate-600"><Star size={14} className="mr-1 inline fill-amber-400 text-amber-500" />{r.rating}/5 · {r.reviewerName}{r.comment ? ` — ${r.comment}` : ''}</p>)}</div>}
          </Card>
          <Card>
            <h2 className="font-bold text-navy">Contact</h2>
            <p className="mt-1 text-sm text-slate-600">Phone numbers and addresses are not shown for sample providers. Use the booking request or in-app message.</p>
            <Button variant="secondary" icon={Phone} disabled className="mt-3" title="Contact details are hidden in demo mode">Phone hidden in demo</Button>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card>
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><CalendarDays size={22} className="text-med" />Request an appointment</h2>
            {p.kind === 'doctor' && p.available === false ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This doctor is temporarily unavailable. Choose another available doctor from the directory.</p> : !bookable ? (
              <p className="mt-3 text-sm text-slate-600">Online booking is available for doctor profiles only. Use the contact route above for this {p.kind === 'bloodbank' ? 'blood bank' : p.kind}.</p>
            ) : (
              <div className="mt-4 space-y-5">
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Slots below are sample data, not live availability. The doctor must confirm your request.</p>
                <fieldset>
                  <legend className="mb-1 text-sm font-semibold text-navy">Consultation type <span className="text-red-600">*</span></legend>
                  <div className="flex gap-2">
                    {p.modes.map((m) => (
                      <button key={m} type="button" aria-pressed={effectiveMode === m} onClick={() => setMode(m)}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${effectiveMode === m ? 'border-med bg-ice text-navy' : 'border-slate-300 hover:border-med'}`}>
                        {m === 'online' ? <Video size={18} /> : <MapPinned size={18} />}{m === 'online' ? 'Online' : 'In person'}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-1 text-sm font-semibold text-navy">Date <span className="text-red-600">*</span></legend>
                  <div className="flex flex-wrap gap-2">
                    {days.map((d) => (
                      <button key={d.iso} type="button" aria-pressed={date === d.iso} onClick={() => { setDate(d.iso); setSlot('') }}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${date === d.iso ? 'border-med bg-ice text-navy' : 'border-slate-300 hover:border-med'}`}>{d.label}</button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="mb-1 text-sm font-semibold text-navy">Time slot <span className="text-red-600">*</span></legend>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {p.slots.map((s) => {
                      const t = taken(s)
                      return (
                        <button key={s} type="button" disabled={t} aria-pressed={slot === s} onClick={() => setSlot(s)}
                          className={`rounded-lg border px-2 py-2 text-sm font-semibold transition ${t ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through' : slot === s ? 'border-med bg-med text-white' : 'border-slate-300 hover:border-med'}`}>
                          {s}{t && <span className="sr-only"> (booked)</span>}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
                <Field label="Reason for visit" required hint="Brief and non-urgent. Do not use this for emergencies.">
                  <textarea className={inputCls} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                </Field>
                {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
                {canBook ? (
                  <Button onClick={submit} loading={busy} className="w-full">Submit booking request</Button>
                ) : me ? (
                  <Button disabled className="w-full" title="Only patient accounts can book">Only patient accounts can book</Button>
                ) : (
                  <Link to="/login" state={{ from: `/doctors/${p.id}` }}><Button className="w-full">Sign in as a patient to book</Button></Link>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
      <Modal open={reportOpen} title={`Report a concern · ${p.name}`} onClose={() => { setReportOpen(false); setReportError('') }}>
        <form className="space-y-3" onSubmit={sendComplaint}>
          <p className="text-sm text-slate-600">This report is visible only to you and MedBridge administrators. For emergencies, contact local emergency services.</p>
          <Field label="Concern type" required><select className={inputCls} value={reportCategory} onChange={(event) => setReportCategory(event.target.value)}><option>Appointment concern</option><option>Professional conduct</option><option>Safety concern</option><option>Other</option></select></Field>
          {myAppointments.length > 0 && <Field label="Related appointment (optional)"><select className={inputCls} value={reportAppointment} onChange={(event) => setReportAppointment(event.target.value)}><option value="">No appointment selected</option>{myAppointments.map((appointment) => <option key={appointment.id} value={appointment.id}>{appointment.date} · {appointment.status}</option>)}</select></Field>}
          <Field label="What happened? Avoid sharing unrelated medical records." required hint="At least 20 characters. Include dates or details that help the admin review."><textarea className={inputCls} rows={4} maxLength={2000} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} /></Field>
          {reportError && <p role="alert" className="text-sm text-red-700">{reportError}</p>}
          <Button type="submit" loading={reportBusy}>Send private report</Button>
        </form>
      </Modal>
    </div>
  )
}
