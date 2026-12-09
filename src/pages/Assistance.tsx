import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Droplet, HandHeart, HeartPulse, Info, Pill, ClipboardList, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import { AREAS, BLOOD_GROUPS } from '../lib/data'
import type { AssistRequest, Task, TaskCategory } from '../lib/types'
import RatingForm from '../components/RatingForm'
import { Button, Card, Chip, Empty, EmergencyNote, Field, inputCls, Modal, PageHeader, StatusChip, Timeline } from '../components/ui'

type Tab = 'blood' | 'medicine' | 'other' | 'support'
const tabs: { id: Tab; label: string; icon: typeof Droplet }[] = [
  { id: 'blood', label: 'Blood', icon: Droplet },
  { id: 'medicine', label: 'Medicine', icon: Pill },
  { id: 'other', label: 'Other medical help', icon: HeartPulse },
  { id: 'support', label: 'Community support', icon: HandHeart },
]
const assistSteps = ['Received', 'Matching', 'Assistance arranged', 'Completed']
const taskSteps = ['Available', 'Assigned', 'In progress', 'Completed']

function AssistTracker({ r }: { r: AssistRequest }) {
  const { setAssistStatus, toast, donors } = useStore()
  const [confirm, setConfirm] = useState(false)
  const cancelled = r.status === 'Cancelled'
  const steps = cancelled ? ['Received', 'Cancelled'] : assistSteps
  const cur = cancelled ? 1 : assistSteps.indexOf(r.status)
  const matches = (r.matches ?? []).map((id) => donors.find((d) => d.id === id)).filter(Boolean)
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold capitalize text-navy">
            {r.type === 'blood' ? `Blood request · ${r.group} · ${r.units} unit${r.units === 1 ? '' : 's'}` : r.type === 'medicine' ? `Medicine request · ${r.medicine}` : 'Medical assistance request'}
          </h3>
          <p className="text-sm text-slate-600">{r.area}{r.hospital ? ` · ${r.hospital}` : ''} · {r.urgency}</p>
          <p className="mt-1 text-sm text-slate-500">{r.details}</p>
        </div>
        <StatusChip status={r.status} />
      </div>
      <div className="mt-4"><Timeline steps={steps} current={cur} failed={cancelled} /></div>
      {r.type === 'blood' && (
        <p className="mt-3 text-sm text-slate-600"><Users size={16} className="mr-1 inline" aria-hidden />{matches.length} sample donor match{matches.length === 1 ? '' : 'es'} found by blood group, area, availability and consent. Contact is routed through a coordinator.</p>
      )}
      {r.type === 'blood' && <p className="mt-1 text-xs text-slate-500">A matching blood group does not confirm compatibility. A hospital or blood-bank professional must confirm.</p>}
      {!['Completed', 'Cancelled'].includes(r.status) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {r.status === 'Assistance arranged' && <Button size="sm" onClick={async () => { try { await setAssistStatus(r.id, 'Completed'); toast('success', 'Marked as completed.') } catch { toast('error', 'Could not update the request.') } }}>Mark completed</Button>}
          <Button size="sm" variant="danger" onClick={() => setConfirm(true)}>Cancel request</Button>
        </div>
      )}
      <Modal open={confirm} title="Cancel this request?" onClose={() => setConfirm(false)}>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Keep it</Button>
          <Button variant="danger" onClick={async () => { try { await setAssistStatus(r.id, 'Cancelled'); setConfirm(false); toast('info', 'Request cancelled.') } catch { toast('error', 'Could not cancel the request.') } }}>Cancel request</Button>
        </div>
      </Modal>
    </Card>
  )
}

function TaskTracker({ t }: { t: Task }) {
  const { taskAction, submitRating, ratings, me, toast } = useStore()
  const cancelled = t.status === 'Cancelled'
  const steps = cancelled ? ['Available', 'Cancelled'] : taskSteps
  const cur = cancelled ? 1 : t.status === 'Completed' ? 4 : taskSteps.indexOf(t.status)
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-navy">{t.category}</h3>
          <p className="text-sm text-slate-600">{t.area}</p>
          <p className="mt-1 text-sm text-slate-500">{t.details}</p>
        </div>
        <StatusChip status={t.status} />
      </div>
      <div className="mt-4"><Timeline steps={steps} current={cur} failed={cancelled} /></div>
      {t.volunteerName && <p className="mt-3 text-sm text-slate-700">Volunteer: <strong>{t.volunteerName}</strong></p>}
      {t.progressNote && <p className="mt-1 text-sm text-slate-600">Latest update: {t.progressNote}</p>}
      {me?.id === t.patientId && t.status === 'Completed' && t.volunteerId && !ratings.some((r) => r.targetType === 'volunteer' && r.taskId === t.id) && <RatingForm key={`vol-rating-${t.id}`} title={`Rate volunteer ${t.volunteerName ?? ''}`} onSubmit={async (rating, comment) => { await submitRating({ targetType: 'volunteer', taskId: t.id, rating, comment }) }} />}
      {['Available', 'Assigned'].includes(t.status) && (
        <div className="mt-4"><Button size="sm" variant="danger" onClick={async () => { const e = await taskAction(t.id, 'cancel'); toast(e ? 'error' : 'info', e ?? 'Request cancelled.') }}>Cancel request</Button></div>
      )}
    </Card>
  )
}

function useSubmit() {
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => void | Promise<void>) => { if (busy) return; setBusy(true); try { await fn() } finally { setBusy(false) } }
  return { busy, run }
}

function BloodTab() {
  const { createAssist, assists, me, donors, registerDonor, setDonorAvailability, toast, mode } = useStore()
  const [f, setF] = useState({ group: '', units: '1', area: me?.area ?? AREAS[0], urgency: 'Urgent', hospital: '', contact: 'In-app message', details: '' })
  const [er, setEr] = useState<Record<string, string>>({})
  const [consent, setConsent] = useState(false)
  const { busy, run } = useSubmit()
  const [dg, setDg] = useState('')
  const [da, setDa] = useState('')
  const [donorAvailabilityFilter, setDonorAvailabilityFilter] = useState('all')
  const [donorGroup, setDonorGroup] = useState('')
  const [donorArea, setDonorArea] = useState(me?.area ?? AREAS[0])
  const [donorConsent, setDonorConsent] = useState(false)
  const [bloodBankName, setBloodBankName] = useState('')
  const [bloodBankRegistration, setBloodBankRegistration] = useState('')
  const [bloodBankPhone, setBloodBankPhone] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [donorBusy, setDonorBusy] = useState(false)
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (!f.group) x.group = 'Choose a blood group.'
    if (!(Number(f.units) >= 1 && Number(f.units) <= 10)) x.units = 'Enter 1 to 10 units.'
    if (f.hospital.trim().length < 3) x.hospital = 'Enter the hospital or blood bank.'
    if (f.details.trim().length < 5) x.details = 'Add a short description.'
    if (!consent) x.consent = 'Please confirm you understand.'
    setEr(x)
    if (Object.keys(x).length) return
    void run(async () => {
      const r = await createAssist({ type: 'blood', group: f.group, units: Number(f.units), area: f.area, urgency: f.urgency as AssistRequest['urgency'], hospital: f.hospital.trim(), contact: f.contact as AssistRequest['contact'], details: f.details.trim() })
      toast('success', r.matches && r.matches.length ? `Request received. ${r.matches.length} sample donor match(es) found.` : 'Request received. No sample donor matches yet.')
      setF((p) => ({ ...p, group: '', hospital: '', details: '' })); setConsent(false)
    })
  }
  const shown = donors.filter((d) => d.verificationStatus === 'Approved' && d.consent && (!dg || d.group === dg) && (!da || d.area === da) && (donorAvailabilityFilter === 'all' || (donorAvailabilityFilter === 'available' ? d.available : !d.available)))
  const mine = assists.filter((r) => r.patientId === me?.id && r.type === 'blood')
  const donorApplication = donors.find((donor) => donor.ownerUid === me?.id)
  const canApplyAsDonor = !donorApplication || donorApplication.verificationStatus === 'Rejected'
  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-bold text-navy">Request blood</h2>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Blood group" required error={er.group}><select className={inputCls} value={f.group} onChange={(e) => set('group', e.target.value)}><option value="">Select</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
              <Field label="Units" required error={er.units}><input className={inputCls} type="number" min={1} max={10} value={f.units} onChange={(e) => set('units', e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Location" required><select className={inputCls} value={f.area} onChange={(e) => set('area', e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
              <Field label="Urgency" required><select className={inputCls} value={f.urgency} onChange={(e) => set('urgency', e.target.value)}><option>Routine</option><option>Urgent</option><option>Critical</option></select></Field>
            </div>
            <Field label="Hospital / blood bank" required error={er.hospital}><input className={inputCls} value={f.hospital} onChange={(e) => set('hospital', e.target.value)} /></Field>
            <Field label="Contact preference" required><select className={inputCls} value={f.contact} onChange={(e) => set('contact', e.target.value)}><option>In-app message</option><option>Phone call via coordinator</option></select></Field>
            <Field label="Details" required error={er.details}><textarea className={inputCls} rows={3} maxLength={300} value={f.details} onChange={(e) => set('details', e.target.value)} /></Field>
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input type="checkbox" className="mt-0.5 h-5 w-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              I understand matching is by blood group only and that a hospital or blood-bank professional must confirm compatibility.
            </label>
            {er.consent && <p role="alert" className="text-xs font-medium text-red-700">{er.consent}</p>}
            {f.urgency === 'Critical' && <EmergencyNote />}
            <Button type="submit" loading={busy} className="w-full bg-red-600 hover:bg-red-700">Submit blood request</Button>
          </form>
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-bold text-navy">Blood donor directory</h2>
          <p className="mb-3 text-xs text-slate-500">{mode === 'demo' ? 'Fictional sample donors.' : 'Only donors approved by an administrator appear here.'} No donor phone numbers or home addresses are shown.</p>
          {me?.role === 'patient' && canApplyAsDonor && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3">
            <h3 className="font-semibold text-red-800">{donorApplication ? 'Correct your donor application and resubmit' : 'Apply to join the donor directory'}</h3><p className="mt-1 text-xs text-slate-600">Provide details for the qualified blood bank that issued your donor card or blood-group certificate. Admin approval is required before your listing becomes visible.</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"><Field label="Blood group" required><select className={inputCls} value={donorGroup} onChange={(e) => setDonorGroup(e.target.value)}><option value="">Select</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field><Field label="Your locality" required><select className={inputCls} value={donorArea} onChange={(e) => setDonorArea(e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field></div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"><Field label="Qualified blood bank / hospital" required><input className={inputCls} value={bloodBankName} onChange={(e) => setBloodBankName(e.target.value)} placeholder="Issuing centre name" /></Field><Field label="Blood bank registration / accreditation ID" required><input className={inputCls} value={bloodBankRegistration} onChange={(e) => setBloodBankRegistration(e.target.value)} placeholder="As printed on your certificate" /></Field><Field label="Blood bank phone" required hint="Used by the reviewer to verify the document"><input className={inputCls} type="tel" value={bloodBankPhone} onChange={(e) => setBloodBankPhone(e.target.value)} placeholder="Centre contact number" /></Field><Field label="Donor card or blood-group certificate" required hint="PDF, JPG or PNG · max 10 MB · only admin reviewers can access"><input className={inputCls} type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onChange={(e) => setProofFile(e.target.files?.[0] ?? null)} /></Field></div>
            {mode === 'demo' && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Judge Demo records the filename only; it does not upload a real document.</p>}
            <label className="mt-3 flex items-start gap-2 text-xs text-slate-700"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={donorConsent} onChange={(e) => setDonorConsent(e.target.checked)} />I consent to admin review of my document and to show only my approved blood group and locality in the donor directory.</label>
            <Button size="sm" className="mt-3 bg-red-600 hover:bg-red-700" loading={donorBusy} disabled={!donorGroup || !bloodBankName.trim() || !bloodBankRegistration.trim() || !bloodBankPhone.trim() || !proofFile || !donorConsent} onClick={async () => { setDonorBusy(true); try { await registerDonor({ group: donorGroup, area: donorArea, bloodBankName, bloodBankRegistration, bloodBankPhone, proofFile: proofFile! }); toast('success', 'Donor application submitted for admin review.') } catch (error) { toast('error', error instanceof Error ? error.message : 'Could not register.') } finally { setDonorBusy(false) } }}>{donorApplication ? 'Resubmit for donor verification' : 'Submit for donor verification'}</Button>
          </div>}
          {donorApplication && (() => { const current = donorApplication; return <div className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg p-3 text-sm ${current.verificationStatus === 'Approved' ? 'bg-emerald-50 text-emerald-800' : current.verificationStatus === 'Rejected' ? 'bg-red-50 text-red-900' : 'bg-amber-50 text-amber-900'}`}><span>{current.verificationStatus === 'Approved' ? 'Your donor profile is approved.' : current.verificationStatus === 'Rejected' ? 'Your application was not approved. Review the reason below, correct your details and resubmit.' : `Donor application: ${current.verificationStatus}. Your listing is hidden until approval.`}{current.reviewNote && <span className="block text-xs">Reviewer note: {current.reviewNote}</span>}</span>{current.verificationStatus === 'Approved' && <Button size="sm" variant="secondary" onClick={async () => { try { await setDonorAvailability(!current.available); toast('success', current.available ? 'You are marked unavailable.' : 'You are listed as available.') } catch { toast('error', 'Could not update donor availability.') } }}>{current.available ? 'Pause listing' : 'Set available'}</Button>}</div>})()}
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select aria-label="Filter by blood group" className={inputCls} value={dg} onChange={(e) => setDg(e.target.value)}><option value="">All groups</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
            <select aria-label="Filter by location" className={inputCls} value={da} onChange={(e) => setDa(e.target.value)}><option value="">All areas</option>{AREAS.map((g) => <option key={g}>{g}</option>)}</select>
            <select aria-label="Filter donors by availability" className={inputCls} value={donorAvailabilityFilter} onChange={(e) => setDonorAvailabilityFilter(e.target.value)}><option value="all">Any availability</option><option value="available">Available only</option><option value="unavailable">Unavailable</option></select>
          </div>
          {shown.length === 0 ? <Empty icon={Droplet} title="No matching donors" text="Try another group or area." /> : (
            <ul className="divide-y divide-slate-100">
              {shown.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span><strong className="text-navy">{d.alias}</strong> · {d.area}</span>
                  <span className="flex items-center gap-2"><Chip tone="red" icon={Droplet}>{d.group}</Chip><Chip tone={d.available ? 'green' : 'grey'}>{d.available ? 'Available' : 'Unavailable'}</Chip></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Tracker title="My blood requests" items={mine.map((r) => <AssistTracker key={r.id} r={r} />)} />
    </div>
  )
}

function Tracker({ title, items }: { title: string; items: React.ReactNode[] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-navy">{title}</h2>
      {items.length === 0 ? <Empty icon={ClipboardList} title="Nothing to track yet" text="Submitted requests will appear here with live status." /> : <div className="space-y-4">{items}</div>}
    </section>
  )
}

function MedicineTab({ kind }: { kind: 'medicine' | 'other' }) {
  const { createAssist, assists, me, toast } = useStore()
  const [f, setF] = useState({ medicine: '', quantity: '', area: me?.area ?? AREAS[0], urgency: 'Routine', rxNote: '', details: '', contact: 'In-app message' })
  const [er, setEr] = useState<Record<string, string>>({})
  const { busy, run } = useSubmit()
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (kind === 'medicine' && f.medicine.trim().length < 2) x.medicine = 'Enter the medicine name.'
    if (kind === 'medicine' && f.quantity.trim().length < 1) x.quantity = 'Enter a quantity.'
    if (f.details.trim().length < 5) x.details = 'Add a short description.'
    setEr(x)
    if (Object.keys(x).length) return
    void run(async () => {
      await createAssist({ type: kind, medicine: kind === 'medicine' ? f.medicine.trim() : undefined, quantity: f.quantity, rxNote: f.rxNote, area: f.area, urgency: f.urgency as AssistRequest['urgency'], contact: f.contact as AssistRequest['contact'], details: f.details.trim() })
      toast('success', 'Request received. A coordinator will review it.')
      setF((p) => ({ ...p, medicine: '', quantity: '', rxNote: '', details: '' }))
    })
  }
  const mine = assists.filter((r) => r.patientId === me?.id && r.type === kind)
  return (
    <div className="space-y-8">
      <Card className="max-w-2xl">
        <h2 className="mb-4 text-lg font-bold text-navy">{kind === 'medicine' ? 'Request medicine' : 'Request other medical assistance'}</h2>
        {kind === 'medicine' && (
          <p className="mb-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><Info size={18} className="mt-0.5 shrink-0" />Regulated medicines need a valid prescription and pharmacist checks. Submitting a request does not guarantee supply.</p>
        )}
        <form onSubmit={submit} className="space-y-4" noValidate>
          {kind === 'medicine' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Medicine name" required error={er.medicine}><input className={inputCls} value={f.medicine} onChange={(e) => set('medicine', e.target.value)} /></Field>
              <Field label="Quantity" required error={er.quantity}><input className={inputCls} value={f.quantity} onChange={(e) => set('quantity', e.target.value)} placeholder="e.g. 2 strips" /></Field>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Location" required><select className={inputCls} value={f.area} onChange={(e) => set('area', e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Urgency" required><select className={inputCls} value={f.urgency} onChange={(e) => set('urgency', e.target.value)}><option>Routine</option><option>Urgent</option><option>Critical</option></select></Field>
          </div>
          {kind === 'medicine' && <Field label="Prescription notes" hint="Say whether you have a valid prescription. Do not upload it here in demo mode."><input className={inputCls} value={f.rxNote} onChange={(e) => set('rxNote', e.target.value)} /></Field>}
          <Field label="Details" required error={er.details}><textarea className={inputCls} rows={3} maxLength={300} value={f.details} onChange={(e) => set('details', e.target.value)} /></Field>
          {f.urgency === 'Critical' && <EmergencyNote />}
          <Button type="submit" loading={busy} className="w-full">Submit request</Button>
        </form>
      </Card>
      <Tracker title={kind === 'medicine' ? 'My medicine requests' : 'My medical assistance requests'} items={mine.map((r) => <AssistTracker key={r.id} r={r} />)} />
    </div>
  )
}

function SupportTab() {
  const { createTask, tasks, me, toast } = useStore()
  const [f, setF] = useState({ category: 'Hospital transport' as TaskCategory, area: me?.area ?? AREAS[0], details: '' })
  const [er, setEr] = useState('')
  const { busy, run } = useSubmit()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (f.details.trim().length < 10) return setEr('Describe what help you need (at least 10 characters). Do not include medical records.')
    setEr('')
    void run(async () => { await createTask({ category: f.category, area: f.area, details: f.details.trim() }); toast('success', 'Request posted. Volunteers can now see it.'); setF((p) => ({ ...p, details: '' })) })
  }
  const mine = tasks.filter((t) => t.patientId === me?.id)
  return (
    <div className="space-y-8">
      <Card className="max-w-2xl">
        <h2 className="mb-4 text-lg font-bold text-navy">Ask for community support</h2>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Type of help" required><select className={inputCls} value={f.category} onChange={(e) => setF((p) => ({ ...p, category: e.target.value as TaskCategory }))}>{['Hospital transport', 'Medical supplies', 'Elderly care', 'Other support'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Location" required><select className={inputCls} value={f.area} onChange={(e) => setF((p) => ({ ...p, area: e.target.value }))}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          </div>
          <Field label="What do you need?" required hint="Volunteers see this text. Keep it practical and avoid private medical details." error={er}>
            <textarea className={inputCls} rows={3} maxLength={300} value={f.details} onChange={(e) => setF((p) => ({ ...p, details: e.target.value }))} />
          </Field>
          <Button type="submit" loading={busy} className="w-full">Post support request</Button>
        </form>
      </Card>
      <Tracker title="My support requests" items={mine.map((t) => <TaskTracker key={t.id} t={t} />)} />
    </div>
  )
}

export default function Assistance({ initialTab }: { initialTab?: Tab }) {
  const [params, setParams] = useSearchParams()
  const tab = ((params.get('tab') as Tab | null) ?? initialTab ?? 'blood') as Tab
  return (
    <div>
      <PageHeader title="Get help" subtitle="Request blood, medicine, other medical assistance or practical community support, then track progress." />
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setParams({ tab: t.id })}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${tab === t.id ? 'border-med bg-med text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-med'}`}>
            <t.icon size={18} className={t.id === 'blood' ? 'text-red-300' : ''} />{t.label}
          </button>
        ))}
      </div>
      <div className="fade-up" key={tab}>
        {tab === 'blood' && <BloodTab />}
        {tab === 'medicine' && <MedicineTab kind="medicine" />}
        {tab === 'other' && <MedicineTab kind="other" />}
        {tab === 'support' && <SupportTab />}
      </div>
    </div>
  )
}
