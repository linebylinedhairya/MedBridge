import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPinned, Video } from 'lucide-react'
import { useStore } from '../lib/store'
import { Button, Card, Empty, Modal, PageHeader, StatusChip, Timeline } from '../components/ui'
import type { Appointment } from '../lib/types'
import type { ReactNode } from 'react'
import RatingForm from '../components/RatingForm'

export const apptSteps = ['Requested', 'Confirmed', 'Completed']
export function apptProgress(s: Appointment['status']) {
  if (s === 'Requested') return { current: 0, failed: false }
  if (s === 'Confirmed' || s === 'Rescheduled') return { current: 1, failed: false }
  if (s === 'Completed') return { current: 3, failed: false }
  return { current: 1, failed: ['Disrupted', 'Cancelled', 'No-show'].includes(s) }
}

export function AppointmentCard({ a, onCancel, feedback }: { a: Appointment; onCancel?: () => void; feedback?: ReactNode }) {
  const pr = apptProgress(a.status)
  const steps = a.status === 'Cancelled' || a.status === 'No-show' ? ['Requested', a.status] : a.status === 'Disrupted' ? ['Appointment booked', 'Doctor unavailable'] : apptSteps
  const cur = a.status === 'Cancelled' || a.status === 'No-show' ? 1 : pr.current
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-navy">{a.providerName}</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={16} />{a.date} at {a.slot}
            <span className="inline-flex items-center gap-1">{a.mode === 'online' ? <Video size={16} /> : <MapPinned size={16} />}{a.mode === 'online' ? 'Online' : 'In person'}</span></p>
          <p className="mt-1 text-sm text-slate-500">Reason: {a.reason}</p>
        </div>
        <StatusChip status={a.status} />
      </div>
      <div className="mt-4"><Timeline steps={steps} current={cur} failed={a.status === 'Disrupted' || a.status === 'Cancelled' || a.status === 'No-show'} /></div>
      {a.status === 'Rescheduled' && <p className="mt-2 text-sm text-slate-600">The doctor rescheduled this appointment to the date and time above.</p>}
      {a.status === 'Disrupted' && <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-900"><strong>{a.disruptedFromProviderName ?? a.providerName} is unavailable.</strong> This booking is no longer active; choose a replacement below.{a.disruptionReason && <span className="mt-1 block">Admin explanation: {a.disruptionReason}</span>}</p>}
      {feedback}
      {onCancel && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status) && (
        <div className="mt-4"><Button variant="danger" size="sm" onClick={onCancel}>Cancel appointment</Button></div>
      )}
    </Card>
  )
}

export default function Appointments() {
  const { appointments, me, providers, setAppointmentStatus, rescheduleAppointment, submitRating, ratings, toast } = useStore()
  const [target, setTarget] = useState<string | null>(null)
  const [replacement, setReplacement] = useState<Record<string, { providerId: string; date: string; slot: string }>>({})
  const mine = appointments.filter((a) => a.patientId === me?.id)
  return (
    <div>
      <PageHeader title="My appointments" subtitle="Status updates from the doctor appear here." action={<Link to="/explore"><Button icon={CalendarDays}>Book new</Button></Link>} />
      {mine.length === 0 ? (
        <Empty icon={CalendarDays} title="No appointments yet" text="Find a doctor and request a sample slot." action={<Link to="/explore"><Button>Find a doctor</Button></Link>} />
      ) : (
        <div className="space-y-4">{mine.map((a) => {
          const rated = ratings.some((r) => r.targetType === 'doctor' && r.appointmentId === a.id)
          const alternatives = providers.filter((p) => p.kind === 'doctor' && p.id !== a.disruptedFromProviderId && p.verified && !p.suspended && p.available !== false)
          const choice = replacement[a.id] ?? { providerId: alternatives[0]?.id ?? '', date: '', slot: '' }
          const provider = alternatives.find((p) => p.id === choice.providerId)
          const busy = !!provider && appointments.some((other) => other.id !== a.id && other.providerId === provider.id && other.date === choice.date && other.slot === choice.slot && ['Requested', 'Confirmed', 'Rescheduled'].includes(other.status))
          const validWeekday = !!provider && (!provider.availableDays || (choice.date && provider.availableDays.includes(new Date(`${choice.date}T12:00:00`).getDay())))
          const reschedulePanel = a.status === 'Disrupted' ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><h3 className="font-semibold text-navy">Choose a replacement appointment</h3><p className="mt-1 text-xs text-slate-700">Your disrupted booking has been released. Rebooking replaces it, so the old booking will not remain active.</p>{alternatives.length === 0 ? <p className="mt-3 text-sm text-slate-700">No other verified doctors are available right now. Please check again later or contact the clinic directly.</p> : <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-navy">Available doctor<select className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal" value={choice.providerId} onChange={(e) => setReplacement((old) => ({ ...old, [a.id]: { ...choice, providerId: e.target.value, slot: '' } }))}>{alternatives.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.area}</option>)}</select></label><label className="text-sm font-semibold text-navy">New date<input className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal" type="date" min={new Date().toISOString().slice(0, 10)} value={choice.date} onChange={(e) => setReplacement((old) => ({ ...old, [a.id]: { ...choice, date: e.target.value, slot: '' } }))} /></label><label className="text-sm font-semibold text-navy">Available slot<select className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal" value={choice.slot} onChange={(e) => setReplacement((old) => ({ ...old, [a.id]: { ...choice, slot: e.target.value } }))}><option value="">Select a slot</option>{provider?.slots.map((s) => { const taken = appointments.some((other) => other.providerId === provider.id && other.date === choice.date && other.slot === s && ['Requested', 'Confirmed', 'Rescheduled'].includes(other.status)); return <option key={s} value={s} disabled={taken}>{s}{taken ? ' · booked' : ''}</option> })}</select></label><div className="flex items-end"><Button disabled={!choice.providerId || !choice.date || !choice.slot || busy || !validWeekday} onClick={async () => { try { await rescheduleAppointment(a.id, choice.providerId, choice.date, choice.slot); toast('success', 'Replacement appointment booked. Your previous booking was released.') } catch (e) { toast('error', e instanceof Error ? e.message : 'Could not rebook this appointment.') } }}>Confirm replacement</Button></div>{choice.date && !validWeekday && <p className="text-xs text-amber-900">That doctor is not available on the selected weekday.</p>}</div>}</div> : null
          return <AppointmentCard key={a.id} a={a} onCancel={() => setTarget(a.id)} feedback={<>{reschedulePanel}{a.status === 'Completed' && !rated ? <RatingForm key={`rating-${a.id}`} onSubmit={async (rating, comment) => { await submitRating({ targetType: 'doctor', appointmentId: a.id, rating, comment }) }} /> : null}</>} />
        })}</div>
      )}
      <Modal open={!!target} title="Cancel this appointment?" onClose={() => setTarget(null)}>
        <p className="text-sm text-slate-600">The doctor will be notified and the slot will be released.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setTarget(null)}>Keep it</Button>
          <Button variant="danger" onClick={async () => { if (!target) return; try { await setAppointmentStatus(target, 'Cancelled'); setTarget(null); toast('success', 'Appointment cancelled.') } catch { toast('error', 'Could not cancel appointment.') } }}>Cancel appointment</Button>
        </div>
      </Modal>
    </div>
  )
}
