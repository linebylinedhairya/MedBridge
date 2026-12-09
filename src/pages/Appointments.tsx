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
  return { current: 1, failed: true }
}

export function AppointmentCard({ a, onCancel, feedback }: { a: Appointment; onCancel?: () => void; feedback?: ReactNode }) {
  const pr = apptProgress(a.status)
  const steps = a.status === 'Cancelled' || a.status === 'No-show' ? ['Requested', a.status] : apptSteps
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
      <div className="mt-4"><Timeline steps={steps} current={cur} failed={a.status === 'Cancelled' || a.status === 'No-show'} /></div>
      {a.status === 'Rescheduled' && <p className="mt-2 text-sm text-slate-600">The doctor rescheduled this appointment to the date and time above.</p>}
      {feedback}
      {onCancel && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status) && (
        <div className="mt-4"><Button variant="danger" size="sm" onClick={onCancel}>Cancel appointment</Button></div>
      )}
    </Card>
  )
}

export default function Appointments() {
  const { appointments, me, setAppointmentStatus, submitRating, ratings, toast } = useStore()
  const [target, setTarget] = useState<string | null>(null)
  const mine = appointments.filter((a) => a.patientId === me?.id)
  return (
    <div>
      <PageHeader title="My appointments" subtitle="Status updates from the doctor appear here." action={<Link to="/explore"><Button icon={CalendarDays}>Book new</Button></Link>} />
      {mine.length === 0 ? (
        <Empty icon={CalendarDays} title="No appointments yet" text="Find a doctor and request a sample slot." action={<Link to="/explore"><Button>Find a doctor</Button></Link>} />
      ) : (
        <div className="space-y-4">{mine.map((a) => {
          const rated = ratings.some((r) => r.targetType === 'doctor' && r.appointmentId === a.id)
          return <AppointmentCard key={a.id} a={a} onCancel={() => setTarget(a.id)} feedback={a.status === 'Completed' && !rated ? <RatingForm key={`rating-${a.id}`} onSubmit={async (rating, comment) => { await submitRating({ targetType: 'doctor', appointmentId: a.id, rating, comment }) }} /> : null} />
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
