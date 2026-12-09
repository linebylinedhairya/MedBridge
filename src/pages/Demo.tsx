import { Link, useNavigate } from 'react-router-dom'
import { Activity, BadgeCheck, HandHeart, RotateCcw, ShieldCheck, UserRound } from 'lucide-react'
import { useStore } from '../lib/store'
import { home } from '../components/Layout'
import { Button, Card, PageHeader } from '../components/ui'

const accounts = [
  { role: 'patient', email: 'patient@carebridge.demo', password: 'demo1234', title: 'Patient', icon: UserRound },
  { role: 'doctor', email: 'doctor@carebridge.demo', password: 'demo1234', title: 'Approved doctor', icon: Activity },
  { role: 'volunteer', email: 'volunteer@carebridge.demo', password: 'demo1234', title: 'Volunteer', icon: HandHeart },
  { role: 'admin', email: 'admin@carebridge.demo', password: 'admin1234', title: 'Admin reviewer', icon: ShieldCheck },
] as const

export default function Demo() {
  const { mode, switchMode, login, resetDemo, firebaseAvailable, toast } = useStore()
  const nav = useNavigate()
  const enter = async (account: typeof accounts[number]) => {
    if (mode !== 'demo') switchMode('demo')
    else {
      const result = await login(account.email, account.password, account.role === 'admin' ? 'admin' : 'general')
      if (result.user) nav(home(result.user.role))
      else toast('error', result.error ?? 'Could not open demo account.')
    }
  }
  return <div className="mx-auto max-w-4xl space-y-6">
    <PageHeader title="Judge demo" subtitle="Explore the patient, doctor, volunteer and admin workflows with fictional sample data." />
    {mode !== 'demo' && <Card className="border-blue-200 bg-ice"><p className="font-semibold text-navy">You are using Firebase accounts.</p><p className="mt-1 text-sm text-slate-700">Switch to the isolated local demo to explore the sample workflows.</p><Button className="mt-3" onClick={() => switchMode('demo')}>Switch to Judge Demo</Button></Card>}
    <div className="grid gap-4 sm:grid-cols-2">
      {accounts.map((a) => <Card key={a.role} className="flex flex-col">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ice text-med"><a.icon size={23} /></span>
        <h2 className="mt-3 font-bold text-navy">{a.title}</h2><p className="mt-1 break-all text-sm text-slate-600">{a.email}</p>
        <Button className="mt-4 w-full" disabled={mode !== 'demo'} onClick={() => void enter(a)}>Open {a.title}</Button>
      </Card>)}
    </div>
    {mode === 'demo' && <Card className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">Reset the sample workflows</h2><p className="text-sm text-slate-600">Restore the original fictional doctors, appointments, donors and tasks in this browser. Your current demo role stays signed in.</p></div><Button variant="secondary" icon={RotateCcw} onClick={() => { if (window.confirm('Reset the fictional judge data for this browser? Your demo role will stay signed in.')) resetDemo() }}>Reset demo data</Button></Card>}
    {firebaseAvailable && <p className="text-center text-sm text-slate-600">Need a real account? <button onClick={() => switchMode('firebase')} className="font-semibold text-med underline">Return to Firebase sign in</button></p>}
    <p className="text-center text-xs text-slate-500"><BadgeCheck className="mr-1 inline" size={14} />All judge demo records are fictional and stored only in this browser. <Link to="/admin/login" className="underline">Admin login</Link></p>
  </div>
}
