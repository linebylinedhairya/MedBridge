import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, CalendarDays, Hourglass, MapPinned, Video } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Appointment } from '../lib/types'
import { Button, Card, Empty, Field, inputCls, Modal, PageHeader, StatusChip, Timeline } from '../components/ui'

function useVerification() {
  const { me, myApplication } = useStore()
  // Seeded demo doctor has an approved listing but no application record.
  const status = myApplication?.status ?? (me?.providerId ? 'Approved' : 'Submitted')
  return { status, app: myApplication, approved: status === 'Approved' && !!me?.providerId }
}

export function DoctorDashboard() {
  const { me, appointments, providers, setAppointmentStatus, toast } = useStore()
  const { status, approved } = useVerification()
  const [resched, setResched] = useState<Appointment | null>(null)
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState('')
  const provider = providers.find((p) => p.id === me?.providerId)

  if (!approved || provider?.suspended) {
    return (
      <div>
        <PageHeader title="Appointment requests" />
        <Empty icon={Hourglass} title={status === 'Suspended' || provider?.suspended ? 'Your listing is suspended' : 'Your account is not verified yet'}
          text="Only approved doctors appear in the directory and receive booking requests. Check your verification status."
          action={<Link to="/doctor/verification"><Button>View verification status</Button></Link>} />
      </div>
    )
  }
  const mine = appointments.filter((a) => a.providerId === me?.providerId)
  const act = (a: Appointment, s: Appointment['status']) => { setAppointmentStatus(a.id, s); toast('success', `Appointment marked ${s}.`) }
  return (
    <div>
      <PageHeader title="Appointment requests" subtitle="Updates here are shown to the patient immediately." action={<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800"><BadgeCheck size={18} />Verified</span>} />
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
            <Button disabled={!date || !slot} onClick={() => { if (resched) setAppointmentStatus(resched.id, 'Rescheduled', { date, slot }); setResched(null); toast('success', 'Appointment rescheduled. The patient was notified.') }}>Save</Button>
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
      <PageHeader title="Verification" subtitle="Doctors are verified manually by a CareBridge admin. You cannot approve yourself." />
      <Card>
        <div className="flex items-center justify-between gap-2"><h2 className="font-bold text-navy">{app?.name ?? me?.name}</h2><StatusChip status={status} /></div>
        {app && <p className="mt-1 text-sm text-slate-600">{app.specialty} · {app.area} · Reg. no. {app.regNo}</p>}
        <div className="mt-5"><Timeline steps={bad ? ['Submitted', 'Pending review', status] : steps} current={bad ? 2 : Math.max(cur, 0) === 3 ? 4 : Math.max(cur, 0)} failed={bad && status !== 'Correction requested'} /></div>
        {app?.adminNote && <p className="mt-4 rounded-lg bg-ice p-3 text-sm text-slate-700"><strong>Reviewer note:</strong> {app.adminNote}</p>}
        {status === 'Approved' && <p className="mt-4 text-sm text-emerald-800">You are verified. Patients can find you and send booking requests.</p>}
        {status === 'Rejected' && <p className="mt-4 text-sm text-red-800">Your application was rejected. Contact support in the full version to appeal.</p>}
        {status === 'Suspended' && <p className="mt-4 text-sm text-red-800">Your listing is suspended and hidden from patients.</p>}
        {status === 'Correction requested' && <div className="mt-4"><Button onClick={() => { resubmitApplication('Corrections made'); toast('success', 'Application resubmitted for review.') }}>Resubmit application</Button></div>}
        {['Pending review', 'Submitted', 'Under review'].includes(status) && <p className="mt-4 text-sm text-slate-600">Your application is waiting for manual review. Credential documents are stored privately and visible only to reviewers in the full version.</p>}
      </Card>
    </div>
  )
}
