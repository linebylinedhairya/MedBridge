import { useState } from 'react'
import { HandHeart, LocateFixed, MapPin, Star } from 'lucide-react'
import { Card, Empty, PageHeader, inputCls } from '../components/ui'
import { useStore } from '../lib/store'
import { AREAS } from '../lib/data'
import { nearestCareBridgeArea } from '../lib/location'
import { useI18n } from '../lib/i18n'

export default function Volunteers() {
  const { t } = useI18n()
  const { volunteers, ratings } = useStore()
  const [area, setArea] = useState('')
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState('')
  const [ratingFloor, setRatingFloor] = useState('0')
  const [ratingOrder, setRatingOrder] = useState('highest')
  const list = volunteers.filter((v) => v.available && (!area || v.area.toLowerCase().includes(area.toLowerCase())) && v.rating >= Number(ratingFloor)).sort((a, b) => Number(b.area.toLowerCase() === area.toLowerCase()) - Number(a.area.toLowerCase() === area.toLowerCase()) || (ratingOrder === 'highest' ? b.rating - a.rating : a.rating - b.rating))
  const locate = () => {
    if (!navigator.geolocation) return setMessage('Location is unavailable. Enter a locality instead.')
    setLocating(true); setMessage('')
    navigator.geolocation.getCurrentPosition(({ coords }) => { setArea(nearestCareBridgeArea(coords.latitude, coords.longitude)); setMessage('Showing volunteers near the closest supported locality.'); setLocating(false) }, () => { setMessage('Location permission was not available. Enter a locality instead.'); setLocating(false) }, { timeout: 10000, maximumAge: 60000 })
  }
  return <div>
    <PageHeader title={t('communityVolunteers')} subtitle="Find available volunteers by Pune locality. They coordinate practical, non-clinical support only." />
    <div className="mb-5 grid gap-2 sm:grid-cols-[minmax(12rem,1fr)_auto_auto]"><input className={inputCls} list="volunteer-localities" placeholder="Type locality, e.g. Baner" value={area} onChange={(e) => setArea(e.target.value)} aria-label="Volunteer locality" /><datalist id="volunteer-localities">{AREAS.map((a) => <option key={a} value={a} />)}</datalist><select className={inputCls} value={ratingFloor} onChange={(e) => setRatingFloor(e.target.value)} aria-label="Minimum volunteer rating"><option value="0">Any rating</option><option value="3">3 stars and up</option><option value="4">4 stars and up</option></select><div className="flex gap-2"><select className={inputCls} value={ratingOrder} onChange={(e) => setRatingOrder(e.target.value)} aria-label="Sort volunteers by rating"><option value="highest">Highest rated</option><option value="lowest">Lowest rated</option></select><button onClick={locate} disabled={locating} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-navy hover:border-med" aria-label="Use my location"><LocateFixed size={18} />Near me</button></div></div>
    {message && <p role="status" className="mb-3 text-sm text-slate-500">{message}</p>}
    {list.length === 0 ? <Empty icon={HandHeart} title="No available volunteers in this locality" text="Try another area or clear the locality filter." /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((v) => {
      const reviews = ratings.filter((r) => r.targetType === 'volunteer' && r.targetId === v.id)
      return <Card key={v.id} className="pop-in">
        <div className="flex items-start justify-between gap-2"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600"><HandHeart size={23} /></span><span className="inline-flex items-center gap-1 font-semibold text-slate-700"><Star size={16} className="fill-amber-400 text-amber-500" />{v.rating > 0 ? v.rating.toFixed(1) : 'New'}<span className="text-xs font-normal text-slate-500">({v.reviewCount} ratings)</span></span></div>
        <h2 className="mt-3 font-bold text-navy">{v.name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={15} />{v.area}, Pune</p><p className="mt-3 text-sm text-slate-700">{v.about}</p>
        {reviews.length > 0 && <div className="mt-3 border-t border-slate-100 pt-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recent feedback</p>{reviews.slice(0, 2).map((r) => <p key={r.id} className="mt-1 text-sm text-slate-600">“{r.comment || `${r.rating} out of 5` }”</p>)}</div>}
        <span className="mt-4 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Available</span>
      </Card>
    })}</div>}
    <p className="mt-5 text-xs text-slate-500">Only volunteers who are available are listed. Exact home addresses and contact details are never public.</p>
  </div>
}
