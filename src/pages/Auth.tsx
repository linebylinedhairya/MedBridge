import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { home } from '../components/Layout'
import { Button, Card, Field, inputCls } from '../components/ui'
import { AREAS, SPECIALTIES } from '../lib/data'

const demo = [
  ['Patient', 'patient@carebridge.demo', 'demo1234'],
  ['Doctor (approved)', 'doctor@carebridge.demo', 'demo1234'],
  ['Volunteer', 'volunteer@carebridge.demo', 'demo1234'],
]

function useLogin(portal: 'general' | 'admin') {
  const { login } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { users } = useStore()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    setTimeout(() => {
      const err = login(email, password, portal)
      setBusy(false)
      if (err) return setError(err)
      const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      const from = (loc.state as { from?: string } | null)?.from
      nav(from && portal === 'general' ? from : u ? home(u.role) : '/')
    }, 400)
  }
  return { email, setEmail, password, setPassword, error, busy, submit }
}

export function Login() {
  const f = useLogin('general')
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-1 text-2xl font-bold text-navy">Sign in</h1>
      <p className="mb-6 text-slate-600">Patients, doctors and volunteers sign in here.</p>
      <Card>
        <form onSubmit={f.submit} className="space-y-4" noValidate>
          <Field label="Email" required><input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} required /></Field>
          <Field label="Password" required><input className={inputCls} type="password" autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} required /></Field>
          {f.error && <p role="alert" className="text-sm font-medium text-red-700">{f.error}</p>}
          <Button type="submit" className="w-full" loading={f.busy}>Sign in</Button>
        </form>
        <p className="mt-4 text-sm text-slate-600">New here? <Link className="font-semibold text-med underline" to="/register">Create an account</Link></p>
      </Card>
      <Card className="mt-4 bg-ice">
        <h2 className="font-bold text-navy">Demo accounts</h2>
        <p className="mb-2 text-xs text-slate-600">Local demo only. Click one to fill the form.</p>
        <ul className="space-y-1">
          {demo.map(([r, e, p]) => (
            <li key={e}>
              <button type="button" onClick={() => { f.setEmail(e); f.setPassword(p) }} className="w-full rounded-lg border border-transparent px-2 py-1.5 text-left text-sm transition hover:border-med hover:bg-white">
                <span className="font-semibold text-navy">{r}</span> <span className="text-slate-600">· {e}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-slate-600">Password for all: demo1234. Admin has a <Link to="/admin/login" className="font-semibold text-med underline">separate login</Link>.</p>
      </Card>
    </div>
  )
}

export function AdminLogin() {
  const f = useLogin('admin')
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white"><ShieldCheck size={26} /></span>
        <div><h1 className="text-2xl font-bold text-navy">Admin portal</h1><p className="text-sm text-slate-600">Authorised reviewers only.</p></div>
      </div>
      <Card>
        <form onSubmit={f.submit} className="space-y-4" noValidate>
          <Field label="Admin email" required><input className={inputCls} type="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} required /></Field>
          <Field label="Password" required><input className={inputCls} type="password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} required /></Field>
          {f.error && <p role="alert" className="text-sm font-medium text-red-700">{f.error}</p>}
          <Button type="submit" className="w-full" loading={f.busy}>Sign in as admin</Button>
        </form>
        <p className="mt-4 rounded-lg bg-ice p-3 text-xs text-slate-700">Demo admin: admin@carebridge.demo / admin1234. In production, admin access is enforced by server-side custom claims, not by hiding this URL.</p>
      </Card>
    </div>
  )
}

export function Register() {
  const { register, toast } = useStore()
  const nav = useNavigate()
  const [role, setRole] = useState<'patient' | 'doctor' | 'volunteer'>('patient')
  const [v, setV] = useState({ name: '', email: '', password: '', area: AREAS[0], specialty: SPECIALTIES[0], regNo: '', experience: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const er: Record<string, string> = {}
    if (v.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'Enter a valid email address.'
    if (v.password.length < 8) er.password = 'Use at least 8 characters.'
    if (role === 'doctor') {
      if (v.regNo.trim().length < 4) er.regNo = 'Enter your medical registration number.'
      if (v.experience === '' || Number(v.experience) < 0 || Number(v.experience) > 60) er.experience = 'Enter years of experience (0-60).'
    }
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    setTimeout(() => {
      const err = register({ name: v.name, email: v.email, password: v.password, role, area: v.area, specialty: v.specialty, regNo: v.regNo, experience: Number(v.experience) || 0 })
      setBusy(false)
      if (err) return setErrors({ email: err })
      toast('success', role === 'doctor' ? 'Application submitted. An admin will review it.' : 'Account created. Welcome to CareBridge.')
      nav(home(role))
    }, 500)
  }

  const roles = [['patient', 'Patient'], ['doctor', 'Doctor'], ['volunteer', 'Volunteer']] as const
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold text-navy">Create your account</h1>
      <p className="mb-6 text-slate-600">Choose how you will use CareBridge.</p>
      <div role="radiogroup" aria-label="Account type" className="mb-4 grid grid-cols-3 gap-2">
        {roles.map(([r, label]) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${role === r ? 'border-med bg-ice text-navy' : 'border-slate-300 bg-white text-slate-600 hover:border-med'}`}>{label}</button>
        ))}
      </div>
      <Card>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Full name" required error={errors.name}><input className={inputCls} value={v.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></Field>
          <Field label="Email" required error={errors.email}><input className={inputCls} type="email" value={v.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
          <Field label="Password" required hint="At least 8 characters." error={errors.password}><input className={inputCls} type="password" value={v.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Area (Pune)" required><select className={inputCls} value={v.area} onChange={(e) => set('area', e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          {role === 'doctor' && (
            <>
              <Field label="Specialty" required><select className={inputCls} value={v.specialty} onChange={(e) => set('specialty', e.target.value)}>{SPECIALTIES.map((a) => <option key={a}>{a}</option>)}</select></Field>
              <Field label="Medical registration number" required hint="Used for manual verification. Credential documents are uploaded securely in the full version." error={errors.regNo}><input className={inputCls} value={v.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
              <Field label="Years of experience" required error={errors.experience}><input className={inputCls} type="number" min={0} max={60} value={v.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Doctor registration creates an application. You will not appear as verified or receive bookings until an admin approves it.</p>
            </>
          )}
          <Button type="submit" className="w-full" loading={busy}>{role === 'doctor' ? 'Submit application' : 'Create account'}</Button>
        </form>
        <p className="mt-4 text-sm text-slate-600">Already registered? <Link className="font-semibold text-med underline" to="/login">Sign in</Link></p>
      </Card>
    </div>
  )
}
