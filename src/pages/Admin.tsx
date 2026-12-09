import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertTriangle, BadgeCheck, CalendarDays, ClipboardList, Droplet, HandHeart, Hospital, Users, MessageSquareWarning } from 'lucide-react'
import { useStore } from '../lib/store'
import type { AssistStatus, DoctorApplication, VerifStatus } from '../lib/types'
import { Button, Card, Chip, Empty, inputCls, PageHeader, StatusChip } from '../components/ui'
import { useI18n } from '../lib/i18n'

export function AdminDashboard() {
  const { t } = useI18n()
  const { applications, users, assists, tasks, appointments, providers, donors, doctorComplaints } = useStore()
  const stats = [
    { icon: BadgeCheck, label: t('Pending doctor applications'), n: applications.filter((a) => ['Submitted', 'Pending review', 'Under review'].includes(a.status)).length },
    { icon: Users, label: t('Users'), n: users.length },
    { icon: Hospital, label: t('Listed providers'), n: providers.length },
    { icon: ClipboardList, label: t('Open medical requests'), n: assists.filter((a) => !['Completed', 'Cancelled'].includes(a.status)).length },
    { icon: HandHeart, label: t('Open support tasks'), n: tasks.filter((t) => ['Available', 'Assigned', 'In progress'].includes(t.status)).length },
    { icon: ClipboardList, label: t('Appointments'), n: appointments.length },
    { icon: Droplet, label: t('Donor applications pending review'), n: donors.filter((d) => d.verificationStatus === 'Pending review').length },
    { icon: CalendarDays, label: t('Disrupted appointments'), n: appointments.filter((a) => a.status === 'Disrupted').length },
    { icon: MessageSquareWarning, label: 'Open doctor reports', n: doctorComplaints.filter((complaint) => !['Resolved', 'Dismissed'].includes(complaint.status)).length },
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
      {a.status === 'Approved' && <p className="mt-4 text-xs text-slate-600">To suspend this doctor, open <Link className="font-semibold text-med underline" to="/admin/providers">Providers</Link> and enter a patient-facing explanation.</p>}
    </Card>
  )
}

export function AdminVerification() {
  const { applications } = useStore()
  const [filter, setFilter] = useState('pending')
  const pending = applications.filter((a) => ['Submitted', 'Pending review', 'Under review', 'Correction requested'].includes(a.status))
  const done = applications.filter((a) => !pending.includes(a))
  const filtered = filter === 'all' ? applications : filter === 'reviewed' ? done : filter === 'under-review' ? pending.filter((a) => a.status === 'Under review') : pending.filter((a) => a.status !== 'Under review')
  return (
    <div>
      <PageHeader title="Doctor verification" subtitle="Only an admin can approve, reject, request corrections or suspend. Every action is logged." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-navy">Doctor applications · {filtered.length}</h2><label className="flex items-center gap-2 text-sm">Filter applications<select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="pending">Pending review</option><option value="under-review">Under review</option><option value="reviewed">Reviewed</option><option value="all">All statuses</option></select></label></div>
      {filtered.length === 0 ? <Empty icon={BadgeCheck} title="No applications in this filter" text="Change the status filter or wait for a new application." /> : <div className="space-y-4">{filtered.map((a) => <ApplicationCard key={a.id} a={a} />)}</div>}
    </div>
  )
}

export function AdminDonors() {
  const { t } = useI18n()
  const { donors, reviewDonor, downloadDonorProof, toast } = useStore()
  const [filter, setFilter] = useState('pending')
  const filtered = donors.filter((donor) => filter === 'all' || donor.verificationStatus === (filter === 'pending' ? 'Pending review' : filter))
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const decide = async (donorId: string, status: 'Approved' | 'Rejected') => {
    const note = notes[donorId]?.trim() ?? ''
    if (status === 'Rejected' && note.length < 5) { setError(t('Add a short reason before rejecting an application.')); return }
    setError('')
    try { await reviewDonor(donorId, status, note); toast('success', `Donor application ${status.toLowerCase()}.`); setNotes((old) => ({ ...old, [donorId]: '' })) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update donor application.') }
  }
  const card = (donor: typeof donors[number]) => <Card key={donor.id}>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-navy">{donor.alias}</h2><p className="text-sm text-slate-600">{donor.group} · {donor.area} · {donor.submittedAt ? new Date(donor.submittedAt).toLocaleDateString() : t('Sample entry')}</p><p className="mt-2 text-sm text-slate-700"><strong>{t('Blood bank')}:</strong> {donor.bloodBankName ?? t('Not supplied')}</p><p className="text-sm text-slate-700"><strong>{t('Registration / accreditation')}:</strong> {donor.bloodBankRegistration ?? t('Sample record')}</p><p className="text-sm text-slate-700"><strong>{t('Verification contact')}:</strong> {donor.bloodBankPhone ?? t('Not supplied')}</p><div className="mt-2">{donor.proofPath ? <Button size="sm" variant="secondary" onClick={async () => { try { await downloadDonorProof(donor.id); toast('success', 'Donor document downloaded securely.') } catch (e) { toast('error', e instanceof Error ? e.message : 'Could not download document.') } }}>{t('Review uploaded document')} · {donor.proofFileName}</Button> : donor.proofFileName ? <p className="text-xs text-amber-800">{t('Demo placeholder')}: {donor.proofFileName}; {t('no real document is stored.')}</p> : <p className="text-xs text-slate-500">{t('No document attached.')}</p>}</div>{donor.reviewNote && <p className="mt-2 text-sm text-slate-600">{t('Reviewer note:')} {donor.reviewNote}</p>}</div><StatusChip status={donor.verificationStatus} /></div>
    {donor.verificationStatus === 'Pending review' && <div className="mt-4 space-y-2"><input className={inputCls} aria-label={`${t('Reviewer note for')} ${donor.alias}`} placeholder={t('Reviewer note (required to reject)')} value={notes[donor.id] ?? ''} onChange={(e) => setNotes((old) => ({ ...old, [donor.id]: e.target.value }))} />{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<div className="flex flex-wrap gap-2"><Button size="sm" icon={BadgeCheck} onClick={() => void decide(donor.id, 'Approved')}>Approve donor</Button><Button size="sm" variant="danger" onClick={() => void decide(donor.id, 'Rejected')}>Reject</Button></div></div>}
  </Card>
  return <div><PageHeader title="Blood donor verification" subtitle="Review the donor’s proof and supplied blood-bank details before approving a public listing." />
    <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><strong>{t('Human review required:')}</strong> {t('verify documents and issuing-centre details through appropriate channels. App approval is not medical eligibility or a substitute for a licensed blood bank’s screening and crossmatch.')}</div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-navy">{t('Donor applications')} · {filtered.length}</h2><label className="flex items-center gap-2 text-sm">{t('Filter status')}<select className={inputCls} value={filter} onChange={(e) => setFilter(e.target.value)}><option value="pending">{t('Pending review')}</option><option value="Approved">{t('Approved')}</option><option value="Rejected">{t('Rejected')}</option><option value="all">{t('All statuses')}</option></select></label></div>
    {filtered.length ? <div className="space-y-4">{filtered.map(card)}</div> : <Empty icon={Droplet} title="No donor applications in this filter" text="Choose another status or wait for a new application." />}
  </div>
}

export function AdminResponse() {
  const { t } = useI18n()
  const { providers, appointments, assists, volunteers, applications, donors } = useStore()
  const [urgencyFilter, setUrgencyFilter] = useState('all')
  const [appointmentFilter, setAppointmentFilter] = useState('disrupted')
  const available = providers.filter((p) => p.kind === 'doctor' && p.verified && !p.suspended && p.available !== false)
  const disrupted = appointments.filter((a) => a.status === 'Disrupted')
  const visibleAppointments = appointments.filter((a) => appointmentFilter === 'all' ? ['Disrupted', 'Rescheduled'].includes(a.status) : a.status === appointmentFilter)
  const recovered = appointments.filter((a) => a.status === 'Rescheduled' && a.disruptedFromProviderId)
  const openAssists = assists.filter((a) => !['Completed', 'Cancelled'].includes(a.status) && (urgencyFilter === 'all' || a.urgency !== 'Routine'))
  const onCall = volunteers.filter((v) => v.available)
  const pendingAdmin = donors.filter((d) => d.verificationStatus === 'Pending review').length + applications.filter((a) => ['Submitted', 'Pending review', 'Under review'].includes(a.status)).length
  const attention = disrupted.length + openAssists.filter((a) => a.urgency === 'Critical').length + pendingAdmin
  const stats = [
    { icon: Activity, label: t('Available healthcare professionals'), count: available.length },
    { icon: CalendarDays, label: t('Appointments needing a replacement'), count: disrupted.length },
    { icon: ClipboardList, label: t('Pending medical assistance requests'), count: openAssists.length },
    { icon: HandHeart, label: t('Available volunteers'), count: onCall.length },
  ]
  const attentionMessage = attention
    ? `${attention} ${t(attention === 1 ? 'item needs administrative attention' : 'items need administrative attention')}`
    : t('No urgent disruption requires attention')
  return <div><PageHeader title="Wakanda Medical Response System" subtitle="Live operational view for the simulated disruption scenario." />
    <div className={`mb-5 flex items-start gap-3 rounded-xl border p-4 ${attention ? 'border-red-200 bg-red-50 text-red-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}><AlertTriangle className="mt-0.5 shrink-0" size={20} /><div><strong>{attentionMessage}</strong><p className="mt-1 text-sm">{t('Doctor outages, urgent medical requests and community support are summarized below.')}</p></div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((item) => <Card key={item.label}><item.icon className="text-med" size={22} /><p className="mt-2 text-3xl font-bold text-navy">{item.count}</p><p className="text-sm text-slate-600">{item.label}</p></Card>)}</div>
    <div className="mt-7 grid gap-6 xl:grid-cols-2"><section><h2 className="mb-3 font-bold text-navy">{t('Available healthcare professionals')} · {available.length}</h2><Card className="mb-5">{available.length ? <ul className="divide-y divide-slate-100">{available.map((p) => <li key={p.id} className="flex justify-between gap-3 py-2 text-sm"><span className="font-semibold text-navy">{p.name}<span className="block font-normal text-slate-600">{p.specialty ?? 'Healthcare'} · {p.area}</span></span><StatusChip status="Available" /></li>)}</ul> : <p className="text-sm text-slate-600">{t('No verified doctors are available.')}</p>}</Card><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-navy">{t('Disrupted appointments')} · {visibleAppointments.length}</h2><select className={inputCls} aria-label={t('Filter disrupted appointments')} value={appointmentFilter} onChange={(e) => setAppointmentFilter(e.target.value)}><option value="Disrupted">{t('Needs replacement')}</option><option value="all">{t('Disrupted and rescheduled')}</option></select></div>{visibleAppointments.length ? <div className="space-y-3">{visibleAppointments.map((a) => <Card key={a.id} className={a.status === 'Disrupted' ? 'border-red-200' : 'border-emerald-200'}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-navy">{a.patientName}</p><p className="text-sm text-slate-600">{a.disruptedFromProviderName ?? a.providerName} · {a.date} · {a.slot}</p></div><StatusChip status={a.status} /></div></Card>)}</div> : <Empty icon={CalendarDays} title={t('No appointments in this filter')} />}
      <Card className="mt-3 bg-emerald-50"><p className="font-semibold text-emerald-900">{t('Recovered appointments:')} {recovered.length}</p><p className="text-sm text-emerald-800">{t('Rebooking replaces the disrupted booking; the old slot is released.')}</p></Card></section>
      <section><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-navy">{t('Medical assistance')} · {openAssists.length}</h2><select className={inputCls} aria-label={t('Filter medical requests by urgency')} value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value)}><option value="all">{t('All open urgency levels')}</option><option value="urgent">{t('Urgent and critical only')}</option></select></div>{openAssists.length ? <div className="space-y-3">{openAssists.map((r) => <Card key={r.id}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold capitalize text-navy">{r.type} · {r.patientName}</p><p className="text-sm text-slate-600">{r.area} · {t(r.urgency)}</p></div><StatusChip status={r.status} /></div></Card>)}</div> : <Empty icon={ClipboardList} title={t('No requests in this filter')} />}
      <h2 className="mb-3 mt-6 font-bold text-navy">{t('Available volunteers')} · {onCall.length}</h2><Card>{onCall.length ? <ul className="divide-y divide-slate-100">{onCall.map((v) => <li key={v.id} className="flex justify-between py-2 text-sm"><span className="font-semibold text-navy">{v.name}</span><span className="text-slate-600">{v.area} · ★ {v.rating.toFixed(1)}</span></li>)}</ul> : <p className="text-sm text-slate-600">{t('No volunteers currently available.')}</p>}</Card></section></div>
  </div>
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
  const { providers, doctorComplaints, reviewDoctorComplaint, setProviderSuspended, toast } = useStore()
  const [suspensionReasons, setSuspensionReasons] = useState<Record<string, string>>({})
  const [suspensionErrors, setSuspensionErrors] = useState<Record<string, string>>({})
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState('open')
  const visibleComplaints = doctorComplaints.filter((complaint) => filter === 'all' || !['Resolved', 'Dismissed'].includes(complaint.status))
  const suspend = async (id: string) => {
    try {
      await setProviderSuspended(id, true, suspensionReasons[id] ?? '')
      toast('success', 'Doctor suspended. Affected patients were notified with this explanation.')
      setSuspensionReasons((current) => ({ ...current, [id]: '' }))
      setSuspensionErrors((current) => ({ ...current, [id]: '' }))
    } catch (error) { setSuspensionErrors((current) => ({ ...current, [id]: error instanceof Error ? error.message : 'Could not suspend this doctor.' })) }
  }
  const reinstate = async (id: string) => {
    try { await setProviderSuspended(id, false); toast('success', 'Doctor reinstated. New booking requests can be received.') }
    catch (error) { toast('error', error instanceof Error ? error.message : 'Could not reinstate this doctor.') }
  }
  const review = async (id: string, status: 'Under review' | 'Resolved' | 'Dismissed') => {
    try {
      await reviewDoctorComplaint(id, status, reviewNotes[id] ?? '')
      toast('success', `Complaint marked ${status.toLowerCase()}. The patient was notified.`)
      setReviewNotes((current) => ({ ...current, [id]: '' }))
    } catch (error) { toast('error', error instanceof Error ? error.message : 'Could not update this complaint.') }
  }
  return (
    <div>
      <PageHeader title="Providers" subtitle="Review private doctor reports and record a patient-facing explanation when suspending a doctor." />
      <section className="mb-7" aria-labelledby="doctor-reports-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 id="doctor-reports-title" className="flex items-center gap-2 font-bold text-navy"><MessageSquareWarning size={20} />Patient doctor reports · {visibleComplaints.length}</h2><select className={inputCls} aria-label="Filter doctor reports" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="open">Open reports</option><option value="all">All reports</option></select></div>
        {visibleComplaints.length === 0 ? <Card><p className="text-sm text-slate-600">No reports need review.</p></Card> : <div className="space-y-3">{visibleComplaints.map((complaint) => <Card key={complaint.id}>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold text-navy">{complaint.category} · {complaint.providerName}</p><p className="text-sm text-slate-600">Reported by {complaint.patientName} · {new Date(complaint.createdAt).toLocaleString()}</p>{complaint.appointmentId && <p className="text-xs text-slate-500">Appointment reference: {complaint.appointmentId}</p>}</div><Chip tone={complaint.status === 'Pending review' ? 'amber' : complaint.status === 'Dismissed' ? 'grey' : complaint.status === 'Resolved' ? 'green' : 'blue'}>{complaint.status}</Chip></div>
          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{complaint.details}</p>
          {complaint.adminNote && <p className="mt-2 text-sm text-slate-600">Previous admin note: {complaint.adminNote}</p>}
          {!['Resolved', 'Dismissed'].includes(complaint.status) && <div className="mt-3 space-y-2"><input className={inputCls} aria-label={`Private response for complaint from ${complaint.patientName}`} placeholder="Private response to patient (required to dismiss)" value={reviewNotes[complaint.id] ?? ''} onChange={(event) => setReviewNotes((current) => ({ ...current, [complaint.id]: event.target.value }))} /><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => void review(complaint.id, 'Under review')}>Mark under review</Button><Button size="sm" onClick={() => void review(complaint.id, 'Resolved')}>Resolve and notify</Button><Button size="sm" variant="danger" onClick={() => void review(complaint.id, 'Dismissed')}>Dismiss</Button></div></div>}
        </Card>)}</div>}
      </section>
      <Card className="overflow-x-auto !p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Name</th><th className="p-3">Type</th><th className="p-3">Area</th><th className="p-3">Status / reason</th><th className="p-3"><span className="sr-only">Action</span></th></tr></thead>
          <tbody>{providers.map((p) => (
            <tr key={p.id} className="border-t border-slate-100">
              <td className="p-3 font-semibold text-navy">{p.name}</td><td className="p-3 capitalize">{p.kind}</td><td className="p-3">{p.area}</td>
              <td className="p-3"><Chip tone={p.suspended ? 'red' : p.kind === 'doctor' && p.available === false ? 'amber' : 'green'}>{p.suspended ? 'Suspended' : p.kind === 'doctor' && p.available === false ? 'Temporarily unavailable' : 'Listed'}</Chip>{p.suspended && p.suspensionReason && <p className="mt-1 max-w-xs text-xs text-slate-600">{p.suspensionReason}</p>}</td>
          <td className="min-w-64 p-3 text-right">{p.suspended ? <Button size="sm" variant="secondary" onClick={() => void reinstate(p.id)}>Reinstate</Button> : <div className="space-y-2"><textarea className={`${inputCls} min-w-56 text-left`} rows={2} maxLength={300} placeholder="Patient-facing suspension explanation (required)" aria-label={`Suspension explanation for ${p.name}`} value={suspensionReasons[p.id] ?? ''} onChange={(event) => setSuspensionReasons((current) => ({ ...current, [p.id]: event.target.value }))} />{suspensionErrors[p.id] && <p role="alert" className="text-left text-xs text-red-700">{suspensionErrors[p.id]}</p>}<Button size="sm" variant="danger" disabled={(suspensionReasons[p.id]?.trim().length ?? 0) < 10} onClick={() => void suspend(p.id)}>Suspend</Button></div>}</td>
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
