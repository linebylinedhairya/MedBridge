import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Building2, Droplet, FlaskConical, Hospital, Pill, Search, SlidersHorizontal, Stethoscope, Star, MapPin, Siren, Video, BadgeCheck, type LucideIcon } from 'lucide-react'
import { useStore } from '../lib/store'
import { AREAS, SPECIALTIES } from '../lib/data'
import type { ProviderKind } from '../lib/types'
import { Card, Chip, Empty, inputCls, PageHeader } from '../components/ui'

const kinds: { id: ProviderKind | 'all' | 'emergency'; label: string; icon: LucideIcon }[] = [
  { id: 'all', label: 'All', icon: Search },
  { id: 'doctor', label: 'Doctors', icon: Stethoscope },
  { id: 'hospital', label: 'Hospitals', icon: Hospital },
  { id: 'clinic', label: 'Clinics', icon: Building2 },
  { id: 'pharmacy', label: 'Pharmacies', icon: Pill },
  { id: 'lab', label: 'Labs', icon: FlaskConical },
  { id: 'bloodbank', label: 'Blood banks', icon: Droplet },
  { id: 'emergency', label: 'Emergency', icon: Siren },
]

export default function Explore() {
  const { providers, appointments } = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [area, setArea] = useState('')
  const [mode, setMode] = useState('')
  const [onlyAvail, setOnlyAvail] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const kind = (params.get('kind') ?? 'all') as ProviderKind | 'all' | 'emergency'

  const list = useMemo(() => providers.filter((p) => {
    if (p.suspended || !p.verified) return false
    if (kind === 'emergency' ? !p.emergency : kind !== 'all' && p.kind !== kind) return false
    if (q && !`${p.name} ${p.specialty ?? ''} ${p.area}`.toLowerCase().includes(q.toLowerCase())) return false
    if (specialty && p.specialty !== specialty) return false
    if (area && p.area !== area) return false
    if (mode && !p.modes.includes(mode as 'online' | 'offline')) return false
    if (onlyAvail && p.kind === 'doctor') {
      const booked = appointments.filter((a) => a.providerId === p.id && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status)).length
      if (booked >= p.slots.length * 5) return false
    }
    return true
  }).sort((a, b) => b.rating - a.rating), [providers, appointments, kind, q, specialty, area, mode, onlyAvail])

  return (
    <div>
      <PageHeader title="Explore healthcare" subtitle="Search sample doctors, hospitals, clinics, pharmacies, labs and blood banks in Pune." />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Provider type">
        {kinds.map((k) => (
          <button key={k.id} role="tab" aria-selected={kind === k.id} onClick={() => setParams(k.id === 'all' ? {} : { kind: k.id })}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${kind === k.id ? 'border-med bg-med text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-med'}`}>
            <k.icon size={18} />{k.label}
          </button>
        ))}
      </div>

      <div className="mb-6 flex gap-2">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-10`} placeholder="Search by name, specialty or area" aria-label="Search providers" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy transition hover:border-med">
          <SlidersHorizontal size={18} />Filters
        </button>
      </div>
      {showFilters && (
        <Card className="fade-up mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-navy">Specialty
            <select className={`${inputCls} mt-1 font-normal`} value={specialty} onChange={(e) => setSpecialty(e.target.value)}><option value="">Any</option>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="text-sm font-semibold text-navy">Location
            <select className={`${inputCls} mt-1 font-normal`} value={area} onChange={(e) => setArea(e.target.value)}><option value="">Any</option>{AREAS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="text-sm font-semibold text-navy">Consultation type
            <select className={`${inputCls} mt-1 font-normal`} value={mode} onChange={(e) => setMode(e.target.value)}><option value="">Any</option><option value="online">Online</option><option value="offline">In person</option></select></label>
          <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-navy"><input type="checkbox" className="h-5 w-5" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} />Has open sample slots</label>
        </Card>
      )}

      <p className="mb-3 text-sm text-slate-600" aria-live="polite">{list.length} result{list.length === 1 ? '' : 's'}</p>
      {list.length === 0 ? (
        <Empty icon={Search} title="No providers match" text="Try removing a filter or searching a different area." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const body = (
              <Card hover className="h-full">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-navy">{p.name}</h2>
                  {p.rating > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-700"><Star size={16} className="text-amber-500" aria-hidden />{p.rating}</span>}
                </div>
                {p.specialty && <p className="text-sm text-med">{p.specialty}{p.experience ? ` · ${p.experience} yrs` : ''}</p>}
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} aria-hidden />{p.area}, Pune</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Chip tone="green" icon={BadgeCheck}>Verified (demo)</Chip>
                  <Chip tone="grey">{p.kind === 'bloodbank' ? 'Blood bank' : p.kind}</Chip>
                  {p.modes.includes('online') && <Chip tone="blue" icon={Video}>Online</Chip>}
                  {p.emergency && <Chip tone="red" icon={Siren}>Emergency desk</Chip>}
                </div>
              </Card>
            )
            return p.kind === 'doctor'
              ? <Link key={p.id} to={`/doctors/${p.id}`} className="block">{body}</Link>
              : <Link key={p.id} to={`/doctors/${p.id}`} className="block">{body}</Link>
          })}
        </div>
      )}
    </div>
  )
}
