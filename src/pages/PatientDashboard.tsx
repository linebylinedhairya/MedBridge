import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarDays, ClipboardList, Droplet, HandHeart, HeartPulse, Pill, Search, MessageCircle } from 'lucide-react'
import { useStore } from '../lib/store'
import { Card, EmergencyNote, PageHeader, StatusChip } from '../components/ui'
import { useI18n } from '../lib/i18n'
import RatingForm from '../components/RatingForm'

export default function PatientDashboard() {
  const { t } = useI18n()
  const { me, appointments, assists, tasks, ratings, submitRating, doctorComplaints } = useStore()
  const a = appointments.filter((x) => x.patientId === me?.id)
  const r = assists.filter((x) => x.patientId === me?.id)
  const supportTasks = tasks.filter((x) => x.patientId === me?.id)
  const myComplaints = doctorComplaints.filter((complaint) => complaint.patientId === me?.id)
  const tasksToRate = supportTasks.filter((task) => task.status === 'Completed' && task.volunteerId && !ratings.some((rating) => rating.targetType === 'volunteer' && rating.taskId === task.id))
  const disrupted = a.filter((x) => x.status === 'Disrupted')
  const stats = [
    { icon: CalendarDays, label: t('appointments'), n: a.filter((x) => ['Requested', 'Confirmed', 'Rescheduled'].includes(x.status)).length },
    { icon: ClipboardList, label: t('getHelp'), n: r.filter((x) => !['Completed', 'Cancelled'].includes(x.status)).length },
    { icon: HandHeart, label: t('tasks'), n: supportTasks.filter((x) => ['Available', 'Assigned', 'In progress'].includes(x.status)).length },
  ]
  const quick = [
    { to: '/explore', icon: Search, label: t('findDoctor') },
    { to: '/blood-requests', icon: Droplet, label: t('requestBlood') },
    { to: '/assistance?tab=medicine', icon: Pill, label: t('requestMedicine') },
    { to: '/assistance?tab=support', icon: HandHeart, label: t('askSupport') },
    { to: '/messages', icon: MessageCircle, label: 'Doctor chats' },
  ]
  return (
    <div className="space-y-8">
      <PageHeader title={`${t('Hello')}, ${me?.name.split(' ')[0]}`} subtitle="Your appointments, requests and support tasks at a glance." />
      {disrupted.length > 0 && <Link to="/appointments" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900"><AlertTriangle className="mt-0.5 shrink-0" size={20} /><span><strong>{disrupted.length} appointment{disrupted.length === 1 ? '' : 's'} need a replacement.</strong><span className="block text-sm">A doctor is unavailable. Review the change and choose another available provider or slot.</span></span></Link>}
      {tasksToRate.length > 0 && <Card className="border-violet-200 bg-violet-50/60"><div className="mb-2"><h2 className="font-bold text-navy">Thank your volunteer</h2><p className="mt-1 text-sm text-slate-600">Your support task is complete. Share a rating to recognize the volunteer’s help.</p></div><div className="divide-y divide-violet-100">{tasksToRate.map((task) => <div key={task.id} className="py-3 first:pt-1"><p className="text-sm font-semibold text-navy">{task.category} · {task.volunteerName}</p><RatingForm key={`dashboard-vol-rating-${task.id}`} title="How was the volunteer support?" onSubmit={async (rating, comment) => { await submitRating({ targetType: 'volunteer', taskId: task.id, rating, comment }) }} /></div>)}</div></Card>}
      {myComplaints.length > 0 && <Card><h2 className="font-bold text-navy">My doctor reports</h2><ul className="mt-2 divide-y divide-slate-100">{myComplaints.map((complaint) => <li key={complaint.id} className="py-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-navy">{complaint.providerName} · {complaint.category}</p><StatusChip status={complaint.status} /></div><p className="mt-1 line-clamp-2 text-sm text-slate-600">{complaint.details}</p>{complaint.adminNote && <p className="mt-1 text-sm text-slate-600">Admin response: {complaint.adminNote}</p>}</li>)}</ul></Card>}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <s.icon size={24} className="text-med" aria-hidden />
            <p className="mt-2 text-3xl font-bold text-navy">{s.n}</p>
            <p className="text-sm text-slate-600">{s.label}</p>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {quick.map((q) => (
          <Link key={q.label} to={q.to}>
            <Card hover className="flex items-center gap-3 !p-4"><q.icon size={22} className="text-med" /><span className="text-sm font-semibold text-navy">{q.label}</span></Card>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-navy">{t('Recent appointments')}</h2><Link to="/appointments" className="text-sm font-semibold text-med">{t('View all')}</Link></div>
          {a.length === 0 ? <p className="text-sm text-slate-500">{t('No appointments yet.')}</p> : (
            <ul className="divide-y divide-slate-100">{a.slice(0, 3).map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 py-2.5 text-sm"><span><strong className="text-navy">{x.providerName}</strong><br />{x.date} · {x.slot}</span><StatusChip status={x.status} /></li>
            ))}</ul>
          )}
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-navy">{t('Requests and support')}</h2><Link to="/assistance" className="text-sm font-semibold text-med">{t('Track all')}</Link></div>
          {r.length + supportTasks.length === 0 ? <p className="text-sm text-slate-500">{t('No requests yet.')}</p> : (
            <ul className="divide-y divide-slate-100">
              {r.slice(0, 3).map((x) => <li key={x.id} className="flex items-center justify-between gap-2 py-2.5 text-sm"><span className="flex items-center gap-2 capitalize"><HeartPulse size={16} className="text-med" />{x.type} request</span><StatusChip status={x.status} /></li>)}
              {supportTasks.slice(0, 3).map((x) => <li key={x.id} className="flex items-center justify-between gap-2 py-2.5 text-sm"><span className="flex items-center gap-2"><HandHeart size={16} className="text-med" />{x.category}</span><StatusChip status={x.status} /></li>)}
            </ul>
          )}
        </Card>
      </div>
      <EmergencyNote />
    </div>
  )
}
