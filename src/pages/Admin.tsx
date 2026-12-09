import { useState } from 'react'
import { BadgeCheck, ClipboardList, HandHeart, Hospital, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import type { AssistStatus, DoctorApplication, VerifStatus } from '../lib/types'
import { Button, Card, Chip, Empty, inputCls, PageHeader, StatusChip } from '../components/ui'

export function AdminDashboard() {
  const { applications, users, assists, tasks, appointments, providers } = useStore()
  const stats = [
    { icon: BadgeCheck, label: 'Pending doctor applications', n: applications.filter((a) => ['Submitted', 'Pending review', 'Under review'].includes(a.status)).length },
    { icon: Users, label: 'Users', n: users.length },
    { icon: Hospital, label: 'Listed providers', n: providers.length },
    { icon: ClipboardList, label: 'Open medical requests', n: assists.filter((a) => !['Completed', 'Cancelled'].includes(a.status)).length },
    { icon: HandHeart, label: 'Open support tasks', n: tasks.filter((t) => ['Available', 'Assigned', 'In progress'].includes(t.status)).length },
    { icon: ClipboardList, label: 'Appointments', n: appointments.length },
  ]
  return (
    <div>
      <PageHeader title="Admin dashboard" subtitle="Platform overview (sample data)." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}><s.icon size={24} className="text-med" aria-hidden /><p className="mt-2 text-3xl font-bold text-navy">{s.n}</p><p className="text-sm text-slate-600">{s.label}</p></Card>
        ))}
      </div>
    </div>
  )
}

function ApplicationCard({ a }: { a: DoctorApplication }) {
  const { reviewApplication, downloadLicense, toast } = useStore()
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const act = async (s: VerifStatus, needNote: boolean) => {
    if (needNote && note.trim().length < 5) return setErr('Add a reason (at least 5 characters) for the doctor.')
    setErr('')
    try { await reviewApplication(a.id, s, note.trim()); toast('success', `Application ${s.toLowerCase()}. Action logged in audit log.`); setNote('') }
    catch (error) { setErr(error instanceof Error ? error.message : 'Could not review this application.') }
  }
  const finished = ['Approved', 'Rejected'].includes(a.status)
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-navy">{a.name}</h2>
          <p className="text-sm text-slate-600">{a.specialty} · {a.area} · {a.experience} yrs</p>
          <p className="text-sm text-slate-500">Registration no: {a.regNo || 'Not provided'}</p>
          <div className="mt-2">{a.licensePath ? <Button size="sm" variant="secondary" onClick={async () => { try { await downloadLicense(a.id); toast('success', 'License document downloaded securely.') } catch (error) { toast('error', error instanceof Error ? error.message : 'Could not download license.') } }}>Review license · {a.licenseFileName}</Button> : a.licenseFileName ? <p className="text-xs text-amber-800">Demo placeholder attached: {a.licenseFileName} (not an actual credential).</p> : <p className="text-xs text-slate-500">Sample application · no credential file.</p>}</div>
        </div>
        <StatusChip status={a.status} />
      </div>
      {a.adminNote && <p className="mt-2 text-sm text-slate-600">Last note: {a.adminNote}</p>}
      {!finished && a.status !== 'Suspended' && (
        <div className="mt-4 space-y-3">
          <input aria-label="Note to doctor" className={inputCls} placeholder="Note to doctor (required for reject or correction)" value={note} onChange={(e) => setNote(e.target.value)} />
          {err && <p role="alert" className="text-xs font-medium text-red-700">{err}</p>}
          <div className="flex flex-wrap gap-2">
            {a.status !== 'Under review' && <Button size="sm" variant="secondary" onClick={() => act('Under review', false)}>Start review</Button>}
            <Button size="sm" onClick={() => act('Approved', false)}>Approve</Button>
            <Button size="sm" variant="secondary" onClick={() => act('Correction requested', true)}>Request correction</Button>
            <Button size="sm" variant="danger" onClick={() => act('Rejected', true)}>Reject</Button>
          </div>
        </div>
      )}
      {a.status === 'Approved' && <div className="mt-4"><Button size="sm" variant="danger" onClick={() => act('Suspended', false)}>Suspend doctor</Button></div>}
    </Card>
  )
}

export function AdminVerification() {
  const { applications } = useStore()
  const pending = applications.filter((a) => ['Submitted', 'Pending review', 'Under review', 'Correction requested'].includes(a.status))
  const done = applications.filter((a) => !pending.includes(a))
  return (
    <div>
      <PageHeader title="Doctor verification" subtitle="Only an admin can approve, reject, request corrections or suspend. Every action is logged." />
      <h2 className="mb-3 font-bold text-navy">Needs attention</h2>
      {pending.length === 0 ? <Empty icon={BadgeCheck} title="No pending applications" text="New doctor registrations will appear here." /> : <div className="space-y-4">{pending.map((a) => <ApplicationCard key={a.id} a={a} />)}</div>}
      {done.length > 0 && <><h2 className="mb-3 mt-8 font-bold text-navy">Reviewed</h2><div className="space-y-4">{done.map((a) => <ApplicationCard key={a.id} a={a} />)}</div></>}
    </div>
  )
}

export function AdminUsers() {
  const { users } = useStore()
  return (
    <div>
      <PageHeader title="Users" subtitle="Demo accounts. Passwords are never shown." />
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Area</th></tr></thead>
          <tbody>{users.map((u) => <tr key={u.id} className="border-t border-slate-100"><td className="p-3 font-semibold text-navy">{u.name}</td><td className="p-3">{u.email}</td><td className="p-3"><Chip tone="blue">{u.role}</Chip></td><td className="p-3">{u.area ?? '-'}</td></tr>)}</tbody>
        </table>
      </Card>
    </div>
  )
}

export function AdminProviders() {
  const { providers, setProviderSuspended, toast } = useStore()
  return (
    <div>
      <PageHeader title="Providers" subtitle="Suspended providers disappear from the directory and cannot receive bookings." />
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Name</th><th className="p-3">Type</th><th className="p-3">Area</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Action</span></th></tr></thead>
          <tbody>{providers.map((p) => (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="p-3 font-semibold text-navy">{p.name}</td><td className="p-3 capitalize">{p.kind}</td><td className="p-3">{p.area}</td>
              <td className="p-3"><Chip tone={p.suspended ? 'red' : 'green'}>{p.suspended ? 'Suspended' : 'Listed'}</Chip></td>
              <td className="p-3 text-right"><Button size="sm" variant={p.suspended ? 'secondary' : 'danger'} onClick={async () => { try { await setProviderSuspended(p.id, !p.suspended); toast('success', p.suspended ? 'Provider reinstated.' : 'Provider suspended.') } catch { toast('error', 'Could not update provider.') } }}>{p.suspended ? 'Reinstate' : 'Suspend'}</Button></td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  )
}

export function AdminRequests() {
  const { assists, tasks, rides, setTransportStatus, setAssistStatus, toast } = useStore()
  const next: Partial<Record<AssistStatus, AssistStatus>> = { Received: 'Matching', Matching: 'Assistance arranged', 'Assistance arranged': 'Completed' }
  return (
    <div>
      <PageHeader title="Requests" subtitle="Coordinators advance medical requests. Volunteer tasks are shown read-only." />
      <h2 className="mb-3 font-bold text-navy">Medical requests</h2>
      {assists.length === 0 ? <Empty icon={ClipboardList} title="No medical requests yet" text="Patient requests will appear here." /> : (
        <div className="space-y-3">{assists.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold capitalize text-navy">{r.type} · {r.patientName}{r.group ? ` · ${r.group}` : ''}{r.medicine ? ` · ${r.medicine}` : ''}</p>
              <p className="text-sm text-slate-600">{r.area} · {r.urgency}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusChip status={r.status} />
              {next[r.status] && <Button size="sm" onClick={async () => { try { await setAssistStatus(r.id, next[r.status]!); toast('success', `Moved to ${next[r.status]}.`) } catch { toast('error', 'Could not update request.') } }}>Move to {next[r.status]}</Button>}
            </div>
          </Card>
        ))}</div>
      )}
      <h2 className="mb-3 mt-8 font-bold text-navy">Volunteer tasks</h2>
      <div className="space-y-3">{tasks.map((t) => (
        <Card key={t.id} className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-semibold text-navy">{t.category} · {t.patientName}</p><p className="text-sm text-slate-600">{t.area}{t.volunteerName ? ` · ${t.volunteerName}` : ''}</p></div>
          <StatusChip status={t.status} />
        </Card>
      ))}</div>
      <h2 className="mb-3 mt-8 font-bold text-navy">Ambulance and hospital vehicles</h2>
      {rides.length === 0 ? <p className="text-sm text-slate-600">No transport requests yet.</p> : <div className="space-y-3">{rides.map((ride) => {
        const next = ride.status === 'Requested' ? 'Confirmed' : ride.status === 'Confirmed' ? 'Vehicle dispatched' : ride.status === 'Vehicle dispatched' ? 'Completed' : null
        return <Card key={ride.id} className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold capitalize text-navy">{ride.kind} · {ride.patientName}</p><p className="text-sm text-slate-600">{ride.hospitalName} · {ride.pickupArea} → {ride.destination}</p><p className="text-xs text-slate-500">{new Date(ride.requestedAt).toLocaleString()}</p></div><div className="flex items-center gap-2"><StatusChip status={ride.status} />{next && <Button size="sm" onClick={async () => { try { await setTransportStatus(ride.id, next); toast('success', `Transport status: ${next}.`) } catch { toast('error', 'Could not update transport status.') } }}>{next}</Button>}</div></Card>
      })}</div>}
    </div>
  )
}

export function AdminAudit() {
  const { audit } = useStore()
  return (
    <div>
      <PageHeader title="Audit logs" subtitle="Sensitive admin actions are recorded here." />
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Time</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Target</th></tr></thead>
          <tbody>{audit.map((l) => <tr key={l.id} className="border-t border-slate-100"><td className="whitespace-nowrap p-3">{new Date(l.at).toLocaleString()}</td><td className="p-3">{l.actor}</td><td className="p-3 font-semibold text-navy">{l.action}</td><td className="p-3">{l.target}</td></tr>)}</tbody>
        </table>
      </Card>
    </div>
  )
}
