import { useState, type FormEvent } from 'react'
import { Ambulance, BusFront, MapPin } from 'lucide-react'
import { useStore } from '../lib/store'
import { AREAS } from '../lib/data'
import { seedProviders } from '../lib/data'
import { Button, Card, EmergencyNote, Field, inputCls, PageHeader, StatusChip } from '../components/ui'

export default function Transport() {
  const { providers, rides, me, bookTransport, setTransportStatus, toast } = useStore()
  const liveHospitals = providers.filter((p) => p.kind === 'hospital' && !p.suspended)
  const hospitals = liveHospitals.length ? liveHospitals : seedProviders.filter((p) => p.kind === 'hospital')
  const mine = rides.filter((ride) => ride.patientId === me?.id)
  const [form, setForm] = useState({ kind: 'ambulance' as 'ambulance' | 'hospital vehicle', hospitalId: '', pickupArea: me?.area ?? AREAS[0], destination: '', requestedAt: '', details: '' })
  const [busy, setBusy] = useState(false)
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!form.hospitalId || form.destination.trim().length < 3 || !form.requestedAt) return toast('error', 'Choose a hospital and complete your trip details.')
    setBusy(true)
    try { await bookTransport({ ...form, destination: form.destination.trim(), requestedAt: new Date(form.requestedAt).toISOString() }); toast('success', 'Transport request sent. The hospital must confirm availability before dispatch.'); setForm((current) => ({ ...current, destination: '', details: '' })) }
    catch (error) { toast('error', error instanceof Error ? error.message : 'Could not send request.') }
    finally { setBusy(false) }
  }
  return <div className="space-y-6">
    <PageHeader title="Hospital transport" subtitle="Request an ambulance or a hospital vehicle and track confirmation." />
    {!liveHospitals.length && <p className="-mt-4 text-xs text-slate-500">Hospital choices are fictional sample providers until an administrator adds local hospitals.</p>}
    <EmergencyNote />
    <Card className="max-w-2xl">
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => setForm((f) => ({ ...f, kind: 'ambulance' }))} aria-pressed={form.kind === 'ambulance'} className={`flex items-center gap-3 rounded-xl border p-3 text-left ${form.kind === 'ambulance' ? 'border-red-400 bg-red-50 text-red-800' : 'border-slate-200'}`}><Ambulance size={22} /><span><strong>Ambulance</strong><small className="block text-xs">Hospital confirmation required</small></span></button>
          <button type="button" onClick={() => setForm((f) => ({ ...f, kind: 'hospital vehicle' }))} aria-pressed={form.kind === 'hospital vehicle'} className={`flex items-center gap-3 rounded-xl border p-3 text-left ${form.kind === 'hospital vehicle' ? 'border-med bg-ice text-navy' : 'border-slate-200'}`}><BusFront size={22} /><span><strong>Hospital vehicle</strong><small className="block text-xs">Availability confirmed by hospital</small></span></button>
        </div>
        <Field label="Hospital / vehicle provider" required><select className={inputCls} value={form.hospitalId} onChange={(e) => set('hospitalId', e.target.value)}><option value="">Choose a hospital</option>{hospitals.map((hospital) => <option key={hospital.id} value={hospital.id}>{hospital.name} · {hospital.area}</option>)}</select></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Pickup locality" required><select className={inputCls} value={form.pickupArea} onChange={(e) => set('pickupArea', e.target.value)}>{AREAS.map((area) => <option key={area}>{area}</option>)}</select></Field><Field label="Requested pickup time" required><input className={inputCls} type="datetime-local" min={new Date().toISOString().slice(0, 16)} value={form.requestedAt} onChange={(e) => set('requestedAt', e.target.value)} /></Field></div>
        <Field label="Destination" required><input className={inputCls} value={form.destination} onChange={(e) => set('destination', e.target.value)} placeholder="Hospital or landmark" /></Field>
        <Field label="Trip notes" hint="Share access or mobility needs. Avoid medical records."><textarea className={inputCls} rows={2} maxLength={300} value={form.details} onChange={(e) => set('details', e.target.value)} /></Field>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This sends a request; it does not dispatch a vehicle or guarantee that one is available. For an emergency, call local emergency services or go to the nearest hospital.</p>
        <Button type="submit" loading={busy} className="w-full">Request {form.kind}</Button>
      </form>
    </Card>
    <section><h2 className="mb-3 text-lg font-bold text-navy">My transport requests</h2>{mine.length === 0 ? <Card><p className="text-sm text-slate-600">Your requests and hospital confirmations will appear here.</p></Card> : <div className="space-y-3">{mine.map((ride) => <Card key={ride.id} className="pop-in"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold capitalize text-navy">{ride.kind} · {ride.hospitalName}</h3><p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={15} />Pickup: {ride.pickupArea} · Destination: {ride.destination}</p><p className="mt-1 text-xs text-slate-500">Requested pickup: {new Date(ride.requestedAt).toLocaleString()}</p></div><StatusChip status={ride.status} /></div>{ride.status === 'Requested' && <Button size="sm" variant="danger" className="mt-3" onClick={async () => { try { await setTransportStatus(ride.id, 'Cancelled'); toast('info', 'Transport request cancelled.') } catch { toast('error', 'Could not cancel request.') } }}>Cancel request</Button>}</Card>)}</div>}</section>
  </div>
}
