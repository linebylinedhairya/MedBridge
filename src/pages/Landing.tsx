import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CalendarDays, CircleHelp, Droplet, HandHeart, HeartPulse, ShieldCheck, Stethoscope, Star, Ambulance } from 'lucide-react'
import { Card, EmergencyNote } from '../components/ui'
import { useI18n } from '../lib/i18n'

const features = [
  { icon: Stethoscope, title: 'Find a doctor', text: 'Search verified doctors, hospitals and clinics by specialty or locality. Check available hours and request an appointment.', action: 'Browse healthcare providers', to: '/explore' },
  { icon: Droplet, title: 'Blood & medical help', text: 'Request blood, medicine or other assistance. See matching approved donors and follow each request status.', action: 'Create or track a request', to: '/blood-requests' },
  { icon: HandHeart, title: 'Volunteer support', text: 'Ask for transport, medical supplies or elderly care. Volunteers can accept the task and share progress.', action: 'Request community support', to: '/assistance' },
  { icon: Star, title: 'Nearby volunteers', text: 'Find available volunteers by Pune locality, compare community ratings and read recent feedback.', action: 'Compare local volunteers', to: '/volunteers' },
  { icon: Ambulance, title: 'Hospital transport', text: 'Request an ambulance or a vehicle from a listed hospital, then track confirmation and dispatch.', action: 'View transport options', to: '/transport' },
]

export default function Landing() {
  const { t } = useI18n()
  return (
    <div className="space-y-14">
      <section className="wakanda-hero grid gap-10 rounded-[2rem] px-6 py-10 text-white sm:px-10 sm:py-14 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:px-14">
        <div className="relative z-10">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-violet-50 shadow-inner"><HeartPulse size={16} className="text-[#e0c779]" />{t('PUNE · CARE, CONNECTED')}</p>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">{t('Better care starts with')} <span className="text-[#c8f1dc]">{t('being connected.')}</span></h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-violet-100 sm:text-lg">{t('MedBridge helps people find healthcare, coordinate medical assistance and bring community support closer—all in one thoughtful place.')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/explore" className="interactive-control inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#281444] shadow-lg shadow-black/10"><CalendarDays size={18} />{t('Explore healthcare')}<ArrowRight size={16} /></Link>
            <Link to="/register" className="interactive-control inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur"><HandHeart size={18} />{t('Join the community')}<ArrowRight size={16} /></Link>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-violet-100"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} className="text-[#d9c27d]" />{t('Privacy-aware demo')}</span><span className="inline-flex items-center gap-1.5"><HeartPulse size={15} className="text-[#c8f1dc]" />{t('Community-first care')}</span></div>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link to="/blood-requests" className="interactive-control rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"><Droplet className="mr-1 inline" size={14} />{t('Blood & medical help')}</Link>
            <Link to="/demo" className="interactive-control rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"><ShieldCheck className="mr-1 inline" size={14} />{t('Judge demo')}</Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event('carebridge:start-guided-tour'))} className="interactive-control rounded-full border border-white/15 px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"><CircleHelp className="mr-1 inline" size={14} />{t('Guided tour')}</button>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:pl-5">
          <div className="absolute -inset-6 rounded-[2rem] bg-teal/20 blur-2xl" aria-hidden />
          <div className="relative rounded-[1.75rem] border border-white/20 bg-white/10 p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-6">
            <div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-[#d9c27d]"><HeartPulse size={24} /></span><span className="rounded-full border border-emerald-200/30 bg-emerald-200/10 px-3 py-1 text-xs font-semibold text-emerald-100">{t('Care, connected')}</span></div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[.18em] text-violet-200">{t('Your healthcare, in one place')}</p><h2 className="mt-2 text-2xl font-bold tracking-tight">{t('A little help goes a long way.')}</h2>
            <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl border border-white/10 bg-white/10 p-4"><CalendarDays size={19} className="text-[#d9c27d]" /><p className="mt-4 text-xs text-violet-100">{t('Appointments')}</p><p className="mt-1 font-semibold">{t('Find a time')}</p></div><div className="rounded-2xl border border-white/10 bg-white/10 p-4"><HandHeart size={19} className="text-[#c8f1dc]" /><p className="mt-4 text-xs text-violet-100">{t('Community')}</p><p className="mt-1 font-semibold">{t('Stronger together')}</p></div></div>
            <div className="-ml-2 mt-4 inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-[#271746]/80 p-3 shadow-xl"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d9c27d] text-[#261344]"><BadgeCheck size={21} /></span><span><strong className="block text-sm">{t('Thoughtful by design')}</strong><span className="text-xs text-violet-200">{t('People before processes')}</span></span></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="services-heading">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-med">{t('What you can do')}</p><h2 id="services-heading" className="mt-1 text-2xl font-bold tracking-tight text-navy sm:text-3xl">{t('Care that connects the next step.')}</h2></div><p className="max-w-lg text-sm leading-6 text-slate-600">{t('Choose a service to see what is available, send a request and follow updates from your dashboard.')}</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {features.map((f) => (
          <Link key={f.title} to={f.to} className="group">
            <Card hover className="flex h-full min-h-56 flex-col">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-teal-50 text-med shadow-sm transition group-hover:scale-105"><f.icon size={24} /></span>
              <h3 className="mt-4 text-lg font-bold text-navy">{t(f.title)}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{t(f.text)}</p>
              <span className="mt-4 flex items-center justify-between gap-2 border-t border-violet-100 pt-3 text-sm font-semibold text-med"><span>{t(f.action)}</span><ArrowRight size={17} className="shrink-0 transition group-hover:translate-x-1" /></span>
            </Card>
          </Link>
        ))}
      </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-bold text-navy"><ShieldCheck size={22} className="text-med" />{t('Trust and safety')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />{t('Doctors appear as verified only after manual admin review.')}</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />{t('Donor phone numbers and home addresses are never shown publicly.')}</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />{t('Blood group matches are not compatibility confirmation. Professionals must confirm.')}</li>
            <li className="flex gap-2"><BadgeCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />{t('Volunteers never see patient medical records.')}</li>
          </ul>
        </Card>
        <div className="space-y-4">
          <EmergencyNote />
          <Card className="bg-ice">
            <h3 className="font-bold text-navy">{t('Try the demo')}</h3>
            <p className="mt-1 text-sm text-slate-700">{t('Open the')} <Link className="font-semibold text-med underline" to="/demo">{t('Judge Demo hub')}</Link> {t('to enter each role with one tap, reset sample data, and explore the doctor approval workflow.')}</p>
          </Card>
        </div>
      </section>
      <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between"><div><h2 className="font-bold text-navy">{t('Take MedBridge with you')}</h2><p className="mt-1 text-sm text-slate-600">{t('Use the install prompt to add this mobile-friendly app to your phone’s home screen.')}</p></div><span className="mt-3 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-800 sm:mt-0"><ShieldCheck size={15} />{t('Installable on supported devices')}</span></div>
      <p className="text-center text-sm text-slate-500"><Link to="/admin/login" className="underline">{t('Admin reviewer login')}</Link></p>
    </div>
  )
}
