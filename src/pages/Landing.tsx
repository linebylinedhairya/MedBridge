import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CalendarDays, CircleHelp, Droplet, HandHeart, HeartPulse, ShieldCheck, Stethoscope, Star, Ambulance } from 'lucide-react'
import { Card, EmergencyNote } from '../components/ui'

const features = [
  { icon: Stethoscope, title: 'Find a doctor', text: 'Search hospitals, clinics and doctors by specialty and area, then request a demo slot.', to: '/explore' },
  { icon: Droplet, title: 'Blood & medical help', text: 'Request blood, medicines or other assistance and track progress.', to: '/blood-requests' },
  { icon: HandHeart, title: 'Volunteer support', text: 'Ask for transport, supplies or elderly care. Volunteers accept and update tasks.', to: '/assistance' },
  { icon: Star, title: 'Nearby volunteers', text: 'Find available local volunteers and see their community ratings.', to: '/volunteers' },
  { icon: Ambulance, title: 'Hospital transport', text: 'Request an ambulance or hospital vehicle and track its confirmation.', to: '/transport' },
]

export default function Landing() {
  return (
    <div className="space-y-14">
      <section className="rounded-3xl bg-gradient-to-br from-navy to-med px-6 py-12 text-white sm:px-12 sm:py-16">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold"><HeartPulse size={16} />Pune demo · WebVerse'26 Track 03</p>
        <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">Healthcare access and community support, connected in one place.</h1>
        <p className="mt-4 max-w-2xl text-lg text-blue-100">
          CareBridge helps people book appointments, arrange blood and medical assistance, and get practical help from volunteers.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
          <Link to="/explore" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-navy transition hover:bg-ice"><CalendarDays size={20} />Explore healthcare</Link>
          <Link to="/blood-requests" className="inline-flex items-center gap-2 rounded-lg border border-white/50 px-5 py-3 font-semibold text-white transition hover:bg-white/10"><Droplet size={20} />Request blood or medical help</Link>
          <Link to="/register" className="inline-flex items-center gap-2 rounded-lg border border-white/50 px-5 py-3 font-semibold text-white transition hover:bg-white/10"><HandHeart size={20} />Volunteer / apply</Link>
          <Link to="/demo" className="inline-flex items-center gap-2 rounded-lg border border-white/50 px-5 py-3 font-semibold text-white transition hover:bg-white/10"><ShieldCheck size={20} />Judge demo</Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event('carebridge:start-guided-tour'))} className="inline-flex items-center gap-2 rounded-lg border border-white/50 px-5 py-3 font-semibold text-white transition hover:bg-white/10"><CircleHelp size={20} />Take a guided tour</button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((f) => (
          <Link key={f.title} to={f.to} className="group">
            <Card hover className="h-full">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ice text-med"><f.icon size={24} /></span>
              <h2 className="mt-4 text-lg font-bold text-navy">{f.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-med">Open <ArrowRight size={16} className="transition group-hover:translate-x-0.5" /></span>
            </Card>
          </Link>
        ))}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><ShieldCheck size={22} className="text-med" />Trust and safety</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />Doctors appear as verified only after manual admin review.</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />Donor phone numbers and home addresses are never shown publicly.</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />Blood group matches are not compatibility confirmation. Professionals must confirm.</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />Volunteers never see patient medical records.</li>
          </ul>
        </Card>
        <div className="space-y-4">
          <EmergencyNote />
          <Card className="bg-ice">
            <h3 className="font-bold text-navy">Try the demo</h3>
            <p className="mt-1 text-sm text-slate-700">Open the <Link className="font-semibold text-med underline" to="/demo">Judge Demo hub</Link> to enter each role with one tap, reset sample data, and explore the doctor approval workflow.</p>
          </Card>
        </div>
      </section>
      <p className="text-center text-sm text-slate-500"><Link to="/admin/login" className="underline">Admin reviewer login</Link></p>
    </div>
  )
}
