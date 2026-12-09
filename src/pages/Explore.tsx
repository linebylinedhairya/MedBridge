import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Building2, Droplet, FlaskConical, Hospital, Pill, Search, SlidersHorizontal, Stethoscope, Star, MapPin, LocateFixed, Siren, Video, BadgeCheck, type LucideIcon } from 'lucide-react'
import { useStore } from '../lib/store'
import { AREAS, SPECIALTIES } from '../lib/data'
import type { ProviderKind } from '../lib/types'
import { Card, Chip, Empty, inputCls, PageHeader } from '../components/ui'
import { nearestMedBridgeArea } from '../lib/location'
import { useI18n } from '../lib/i18n'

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
  const { t } = useI18n()
  const { providers, appointments, ratings } = useStore()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [area, setArea] = useState('')
  const [mode, setMode] = useState('')
  const [onlyAvail, setOnlyAvail] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationMessage, setLocationMessage] = useState('')
  const kind = (params.get('kind') ?? 'all') as ProviderKind | 'all' | 'emergency'

  const list = useMemo(() => providers.filter((p) => {
    if (p.suspended || !p.verified || (p.kind === 'doctor' && p.available === false)) return false
    if (kind === 'emergency' ? !p.emergency : kind !== 'all' && p.kind !== kind) return false
    if (q && !`${p.name} ${p.specialty ?? ''} ${p.area}`.toLowerCase().includes(q.toLowerCase())) return false
    if (specialty && p.specialty !== specialty) return false
    if (area && !p.area.toLowerCase().includes(area.trim().toLowerCase())) return false
    if (mode && !p.modes.includes(mode as 'online' | 'offline')) return false
    if (onlyAvail && p.kind === 'doctor' && !Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d }).some((d) =>
      (!p.availableDays || p.availableDays.includes(d.getDay())) && p.available !== false && p.slots.some((slot) => !appointments.some((a) => a.providerId === p.id && a.date === d.toISOString().slice(0, 10) && a.slot === slot && ['Requested', 'Confirmed', 'Rescheduled'].includes(a.status))))) return false
    return true
  }).sort((a, b) => Number(b.area.toLowerCase() === area.toLowerCase()) - Number(a.area.toLowerCase() === area.toLowerCase()) || b.rating - a.rating), [providers, appointments, kind, q, specialty, area, mode, onlyAvail])

  const useLocation = () => {
    if (!navigator.geolocation) return setLocationMessage('Location is unavailable in this browser. Enter a Pune locality instead.')
    setLocating(true); setLocationMessage('')
    navigator.geolocation.getCurrentPosition(({ coords }) => { setArea(nearestMedBridgeArea(coords.latitude, coords.longitude)); setLocationMessage('Showing providers near the closest supported locality.') ; setLocating(false) }, () => { setLocationMessage('Location permission was not available. Enter a Pune locality instead.'); setLocating(false) }, { timeout: 10000, maximumAge: 60000 })
  }

  return (
    <div>
      <PageHeader title="Explore healthcare" subtitle="Search sample doctors, hospitals, clinics, pharmacies, labs and blood banks in Pune." />
      <div className="mb-4 flex gap-2 overflow-x-auto px-1 py-1" role="tablist" aria-label={t('Provider type')}>
        {kinds.map((k) => (
          <button key={k.id} role="tab" aria-selected={kind === k.id} onClick={() => setParams(k.id === 'all' ? {} : { kind: k.id })}
            className={`provider-kind-tab relative inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-med/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f7fc] ${kind === k.id ? 'z-[1] border-med bg-med text-white shadow-md shadow-violet-900/15' : 'border-slate-300 bg-white text-slate-700 hover:z-[1] hover:border-med hover:bg-violet-50'}`}>
            <k.icon size={18} />{t(k.label)}
          </button>
        ))}
      </div>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputCls} pl-10`} placeholder={t('Search by name, specialty or area')} aria-label={t('Search providers')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex gap-2 sm:w-[21rem]">
          <input className={inputCls} list="carebridge-localities" placeholder={t('Locality, e.g. Kothrud')} aria-label={t('Search locality')} value={area} onChange={(e) => setArea(e.target.value)} />
          <datalist id="carebridge-localities">{AREAS.map((item) => <option key={item} value={item} />)}</datalist>
          <button type="button" onClick={useLocation} disabled={locating} title="Use my location" aria-label="Use my location" className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-navy hover:border-med disabled:opacity-50"><LocateFixed size={19} /></button>
        </div>
        <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-navy transition hover:border-med">
          <SlidersHorizontal size={18} />{t('Filters')}
        </button>
      </div>
      {showFilters && (
        <Card className="fade-up mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-navy">{t('Specialty')}
            <select className={`${inputCls} mt-1 font-normal`} value={specialty} onChange={(e) => setSpecialty(e.target.value)}><option value="">{t('Any')}</option>{SPECIALTIES.map((s) => <option key={s}>{t(s)}</option>)}</select></label>
          <label className="text-sm font-semibold text-navy">{t('Consultation type')}
            <select className={`${inputCls} mt-1 font-normal`} value={mode} onChange={(e) => setMode(e.target.value)}><option value="">{t('Any')}</option><option value="online">{t('Online')}</option><option value="offline">{t('In person')}</option></select></label>
          <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-navy"><input type="checkbox" className="h-5 w-5" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} />{t('Has open sample slots')}</label>
        </Card>
      )}

      {locationMessage && <p className="mb-3 text-xs text-slate-500" role="status">{locationMessage}</p>}

      <p className="mb-3 text-sm text-slate-600" aria-live="polite">{list.length} {t('results')}</p>
      {list.length === 0 ? (
        <Empty icon={Search} title="No providers match" text="Try removing a filter or searching a different area." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const reviews = ratings.filter((r) => r.targetType === 'doctor' && r.targetId === p.id)
            const currentRating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : p.rating
            const body = (
              <Card hover className="h-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">{p.kind === 'doctor' && p.photoURL && <img src={p.photoURL} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />}<h2 className="font-bold text-navy">{p.name}</h2></div>
                  {currentRating > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-700"><Star size={16} className="fill-amber-400 text-amber-500" aria-hidden />{currentRating.toFixed(1)}</span>}
                </div>
                {p.specialty && <p className="text-sm text-med">{p.specialty}{p.experience ? ` · ${p.experience} yrs` : ''}</p>}
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} aria-hidden />{p.area}, Pune</p>
                {p.kind === 'doctor' && <p className="mt-2 text-xs text-slate-600"><strong>{t('Hours')}:</strong> {p.slots.slice(0, 4).join(' · ')}{p.slots.length > 4 ? '…' : ''}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Chip tone="green" icon={BadgeCheck}>{t('Verified (demo)')}</Chip>
                  <Chip tone="grey">{t(p.kind === 'bloodbank' ? 'Blood banks' : p.kind === 'doctor' ? 'Doctors' : p.kind === 'hospital' ? 'Hospitals' : p.kind === 'clinic' ? 'Clinics' : p.kind === 'pharmacy' ? 'Pharmacies' : 'Labs')}</Chip>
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
