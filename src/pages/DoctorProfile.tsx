import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CalendarDays, MapPin, Phone, Star, Video, MapPinned, Siren } from 'lucide-react'
import { useStore } from '../lib/store'
import { Button, Card, Chip, Empty, Field, inputCls } from '../components/ui'
import type { Mode } from '../lib/types'

const dates = () => Array.from({ length: 5 }, (_, i) => {
  const d = new Date(); d.setDate(d.getDate() + i + 1)
  return { iso: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) }
})

export default function DoctorProfile() {
  const { id } = useParams()
  const { providers, appointments, me, bookAppointment, toast } = useStore()
  const nav = useNavigate()
  const p = providers.find((x) => x.id === id)
  const days = useMemo(dates, [])
  const [mode, setMode] = useState<Mode | ''>('')
  const [date, setDate] = useState(days[0].iso)
  const [slot, setSlot] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (!p || p.suspended) return <Empty icon={Siren} title="Provider not found" action={<Link to="/explore"><Button variant="secondary">Back to directory</Button></Link>} />

  const taken = (s: string) => appointments.some((a) => a.providerId === p.id && a.date === date && a.slot === s && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))
  const bookable = p.kind === 'doctor' && p.slots.length > 0
  const canBook = me?.role === 'patient'
  const effectiveMode = mode || (p.modes.length === 1 ? p.modes[0] : '')

  const submit = () => {
    setErr('')
    if (!effectiveMode) return setErr('Choose online or in-person consultation.')
    if (!slot) return setErr('Choose a time slot.')
    if (reason.trim().length < 3) return setErr('Add a short reason for the visit (non-urgent).')
    setBusy(true)
    setTimeout(() => {
      const e = bookAppointment({ providerId: p.id, mode: effectiveMode, date, slot, reason: reason.trim() })
      setBusy(false)
      if (e) return setErr(e)
      toast('success', 'Appointment requested. You can track it under Appointments.')
      nav('/appointments')
    }, 500)
  }

  return (
    <div>
      <Link to="/explore" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-med"><ArrowLeft size={18} />Back to directory</Link>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h1 className="text-2xl font-bold text-navy">{p.name}</h1>
            {p.specialty && <p className="text-med">{p.specialty}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Chip tone="green" icon={BadgeCheck}>Verified by admin (demo)</Chip>
              {p.rating > 0 && <Chip tone="amber" icon={Star}>{p.rating} sample rating</Chip>}
              {p.modes.map((m) => <Chip key={m} tone="blue" icon={m === 'online' ? Video : MapPinned}>{m === 'online' ? 'Online' : 'In person'}</Chip>)}
            </div>
            <p className="mt-4 flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} />{p.area}, Pune</p>
            {p.experience ? <p className="mt-1 text-sm text-slate-600">{p.experience} years experience (sample)</p> : null}
            <p className="mt-4 text-sm text-slate-700">{p.about}</p>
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
            {!bookable ? (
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
    </div>
  )
}
