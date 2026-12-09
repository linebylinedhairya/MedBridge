import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleHelp, X } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Role } from '../lib/types'

interface TourStep { title: string; description: string; path: string }

const visitorSteps: TourStep[] = [
  { title: 'Welcome to MedBridge', description: 'MedBridge brings care search, appointment requests and community assistance together. It is a demonstration platform, not an emergency dispatch service.', path: '/' },
  { title: 'Explore healthcare', description: 'Search the sample provider directory by speciality or locality, check listed hours and request a suitable appointment after signing in.', path: '/explore' },
  { title: 'Preview every role', description: 'The Judge Demo hub lets you explore patient, doctor, volunteer and admin workflows using fictional sample data.', path: '/demo' },
  { title: 'Create your account', description: 'Patients, doctors and volunteers can register. Doctor applications require a license and are reviewed before the listing is public. Admin access is provisioned separately.', path: '/register' },
]

const stepsByRole: Record<Role, TourStep[]> = {
  patient: [
    { title: 'Your patient dashboard', description: 'See upcoming bookings, requests and support tasks. Any appointment disrupted by a doctor outage appears here with a link to recover it.', path: '/patient/dashboard' },
    { title: 'Find a doctor', description: 'Search by name, speciality or locality, review ratings and request an available appointment slot.', path: '/explore' },
    { title: 'Appointments and recovery', description: 'Track booking status here. If a doctor becomes unavailable, choose another verified provider and an open slot. Rebooking releases the old booking.', path: '/appointments' },
    { title: 'Blood requests and donor sign-up', description: 'Request blood and filter approved donor listings. To apply as a donor, provide your blood bank details and proof; an admin reviews it before listing.', path: '/blood-requests' },
    { title: 'Medical and practical help', description: 'Request prescribed medicine or practical support such as supplies and elderly care, then track the request status.', path: '/assistance' },
    { title: 'Hospital transport', description: 'Request an ambulance or a vehicle from a listed hospital and follow its confirmation and dispatch status.', path: '/transport' },
    { title: 'Find community volunteers', description: 'Browse nearby volunteers and ratings. Use Get help to post a support task that a volunteer can accept and update.', path: '/volunteers' },
  ],
  doctor: [
    { title: 'Verification status', description: 'Your medical registration details and license are reviewed by an admin. Only approved doctors appear in the patient directory.', path: '/doctor/verification' },
    { title: 'Set your public hours', description: 'On your appointments dashboard, choose available weekdays and enter appointment times so patients can find suitable slots.', path: '/doctor/dashboard' },
    { title: 'Manage bookings and disruptions', description: 'Confirm, reschedule or complete appointment requests. If you cannot attend, choose Mark unavailable; affected patients will see the disruption and can rebook.', path: '/doctor/dashboard' },
  ],
  volunteer: [
    { title: 'Find support tasks', description: 'Your task board lists community requests such as transport, medical supplies and elderly care.', path: '/volunteer/dashboard' },
    { title: 'Accept and update a task', description: 'Accept an available task, mark it in progress, add updates and mark it complete so the patient can follow along.', path: '/volunteer/dashboard' },
    { title: 'Explore local services', description: 'You can also browse healthcare providers and nearby volunteers to understand the support available in the community.', path: '/explore' },
  ],
  admin: [
    { title: 'Admin overview', description: 'Start here for pending applications, users, providers, requests and appointment totals.', path: '/admin/dashboard' },
    { title: 'Wakanda response center', description: 'Monitor available doctors, disrupted appointments, pending medical requests and available volunteers. The recovered count updates when a patient rebooks.', path: '/admin/response' },
    { title: 'Verify doctors', description: 'Review medical registration details and submitted license documents. Approve, request corrections or reject with a note.', path: '/admin/doctor-verification' },
    { title: 'Review blood donors', description: 'Check the donor’s supplied blood bank details and uploaded proof before approving or rejecting their listing.', path: '/admin/donor-verification' },
    { title: 'Coordinate requests', description: 'Advance medical-assistance and transport requests as their status changes. Volunteer tasks and their progress are visible here.', path: '/admin/requests' },
    { title: 'Manage providers', description: 'Review the provider directory and temporarily suspend or reinstate a listing.', path: '/admin/providers' },
    { title: 'Review users and audit history', description: 'Inspect account roles and areas, then review the audit log of sensitive admin actions.', path: '/admin/users' },
    { title: 'Audit log', description: 'Every sensitive review and administrative action is recorded with an actor and timestamp.', path: '/admin/audit-logs' },
  ],
}

export default function GuidedTour() {
  const { me, mode } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [tourRole, setTourRole] = useState<Role | 'visitor'>('visitor')
  const [index, setIndex] = useState(0)
  const steps = useMemo(() => tourRole === 'visitor' ? visitorSteps : stepsByRole[tourRole], [tourRole])
  const step = steps[index]
  const completionKey = me ? `carebridge-guided-tour-v1:${me.id}` : 'carebridge-guided-tour-v1:visitor'

  useEffect(() => {
    if (!me) return
    let complete = false
    try { complete = localStorage.getItem(`carebridge-guided-tour-v1:${me.id}`) === 'complete' } catch { /* local storage may be unavailable */ }
    setTourRole(me.role)
    setIndex(0)
    setOpen(!complete)
  }, [me?.id, me?.role])

  useEffect(() => {
    const start = () => {
      setTourRole(me?.role ?? 'visitor')
      setIndex(0)
      setOpen(true)
    }
    window.addEventListener('carebridge:start-guided-tour', start)
    return () => window.removeEventListener('carebridge:start-guided-tour', start)
  }, [me?.role])

  useEffect(() => {
    if (open && step && location.pathname !== step.path) navigate(step.path)
  }, [open, index, step?.path, navigate])

  const finish = () => {
    try { localStorage.setItem(completionKey, 'complete') } catch { /* guide remains available from its button */ }
    setOpen(false)
  }
  const start = () => {
    setTourRole(me?.role ?? 'visitor')
    setIndex(0)
    setOpen(true)
  }
  const next = () => {
    if (index >= steps.length - 1) { finish(); return }
    setIndex((current) => current + 1)
  }

  return <>
    {open && step && <section className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-4 z-[60] w-[min(94vw,28rem)] max-h-[min(66vh,34rem)] overflow-y-auto rounded-2xl border border-blue-200 bg-white p-4 shadow-2xl sm:bottom-24 sm:right-6 sm:p-5" role="dialog" aria-label="MedBridge guided tour" aria-live="polite">
      <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ice text-med"><CircleHelp size={22} /></span><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-med">{mode === 'demo' && tourRole !== 'visitor' ? 'Judge demo · ' : ''}{tourRole} tour · Step {index + 1} of {steps.length}</p><h2 className="mt-1 text-lg font-bold text-navy">{step.title}</h2></div><button type="button" onClick={finish} aria-label="Close guided tour" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={20} /></button></div>
      <p className="mt-3 text-sm leading-relaxed text-slate-700">{step.description}</p>
      <p className="mt-2 text-xs text-slate-500">{location.pathname === step.path ? 'You are on this screen now. Take a look, then continue when you’re ready.' : 'You can continue the tour from here, or return to the screen for this step.'}</p>
      {location.pathname !== step.path && <button type="button" onClick={() => navigate(step.path)} className="mt-2 text-sm font-semibold text-med underline">Return to this step</button>}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"><button type="button" onClick={finish} className="rounded-lg px-2 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50">Skip tour</button><div className="flex gap-2"><button type="button" disabled={index === 0} onClick={() => setIndex((current) => Math.max(0, current - 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-navy hover:bg-slate-50 disabled:opacity-40"><ArrowLeft size={16} />Back</button><button type="button" onClick={next} className="inline-flex items-center gap-1 rounded-lg bg-med px-3 py-2 text-sm font-semibold text-white hover:bg-med-dark">{index === steps.length - 1 ? 'Finish' : 'Next'}{index !== steps.length - 1 && <ArrowRight size={16} />}</button></div></div>
    </section>}
    {!open && <button type="button" onClick={start} aria-label="Start guided tour" className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-4 z-[60] inline-flex items-center gap-2 rounded-full bg-med px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-med-dark focus:outline-none focus:ring-4 focus:ring-med/30 sm:bottom-24 sm:right-6"><CircleHelp size={19} />Guided tour</button>}
  </>
}
