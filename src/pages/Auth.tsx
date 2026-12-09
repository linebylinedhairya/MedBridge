import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { home } from '../components/Layout'
import { Button, Card, Field, inputCls } from '../components/ui'
import { AREAS, SPECIALTIES } from '../lib/data'
import { useI18n } from '../lib/i18n'

const demo = [
  ['Patient', 'patient@carebridge.demo', 'demo1234'],
  ['Doctor (approved)', 'doctor@carebridge.demo', 'demo1234'],
  ['Volunteer', 'volunteer@carebridge.demo', 'demo1234'],
]

function useLogin(portal: 'general' | 'admin') {
  const { login, mode, sendPasswordReset } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetBusy, setResetBusy] = useState(false)
  const [resetError, setResetError] = useState('')
  const [resetMessage, setResetMessage] = useState('')
  const sendReset = async () => {
    setResetError('')
    setResetMessage('')
    if (mode === 'demo') return setResetMessage('Demo accounts use the password shown in the demo account list; they do not use email resets.')
    const address = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(address)) return setResetError('Enter your account email above first.')
    setResetBusy(true)
    try {
      await sendPasswordReset(address)
      setResetMessage('If an account uses that email, Firebase will send a password-reset link. Check the inbox and spam folder.')
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : ''
      if (code === 'auth/user-not-found') setResetMessage('If an account uses that email, Firebase will send a password-reset link. Check the inbox and spam folder.')
      else setResetError('Could not send the reset email. Please try again later.')
    } finally {
      setResetBusy(false)
    }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const result = await login(email, password, portal)
      if (result.error || !result.user) return setError(result.error ?? 'Could not sign in.')
      const from = (loc.state as { from?: string } | null)?.from
      nav(from && portal === 'general' ? from : home(result.user.role))
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not sign in.') }
    finally { setBusy(false) }
  }
  return { email, setEmail, password, setPassword, error, busy, submit, mode, resetBusy, resetError, resetMessage, sendReset }
}

export function Login() {
  const { t } = useI18n()
  const f = useLogin('general')
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-1 text-2xl font-bold text-navy">{t('Sign in')}</h1>
      <p className="mb-6 text-slate-600">{t('Patients, doctors and volunteers sign in here.')}</p>
      <Card>
        <form onSubmit={f.submit} className="space-y-4" noValidate>
          <Field label="Email" required><input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} required /></Field>
          <Field label="Password" required><input className={inputCls} type="password" autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} required /></Field>
          <div className="-mt-2 flex justify-end"><button type="button" className="text-sm font-semibold text-med underline" disabled={f.resetBusy} onClick={() => void f.sendReset()}>{f.resetBusy ? 'Sending reset link…' : 'Forgot password?'}</button></div>
          {f.resetError && <p role="alert" className="text-sm font-medium text-red-700">{f.resetError}</p>}
          {f.resetMessage && <p role="status" className="text-sm text-slate-600">{f.resetMessage}</p>}
          {f.error && <p role="alert" className="text-sm font-medium text-red-700">{f.error}</p>}
          <Button type="submit" className="w-full" loading={f.busy}>Sign in</Button>
        </form>
        <p className="mt-4 text-sm text-slate-600">{t('New here?')} <Link className="font-semibold text-med underline" to="/register">{t('Create an account')}</Link></p>
      </Card>
      {f.mode === 'demo' && <Card className="mt-4 bg-ice">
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
      </Card>}
    </div>
  )
}

export function AdminLogin() {
  const { t } = useI18n()
  const f = useLogin('admin')
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white"><ShieldCheck size={26} /></span>
        <div><h1 className="text-2xl font-bold text-navy">{t('Admin portal')}</h1><p className="text-sm text-slate-600">{t('Authorised reviewers only.')}</p></div>
      </div>
      <Card>
        <form onSubmit={f.submit} className="space-y-4" noValidate>
          <Field label="Admin email" required><input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} required /></Field>
          <Field label="Password" required><input className={inputCls} type="password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} required /></Field>
          <div className="-mt-2 flex justify-end"><button type="button" className="text-sm font-semibold text-med underline" disabled={f.resetBusy} onClick={() => void f.sendReset()}>{f.resetBusy ? 'Sending reset link…' : 'Forgot password?'}</button></div>
          {f.resetError && <p role="alert" className="text-sm font-medium text-red-700">{f.resetError}</p>}
          {f.resetMessage && <p role="status" className="text-sm text-slate-600">{f.resetMessage}</p>}
          {f.error && <p role="alert" className="text-sm font-medium text-red-700">{f.error}</p>}
          <Button type="submit" className="w-full" loading={f.busy}>{t('Sign in as admin')}</Button>
        </form>
        {f.mode === 'demo' ? <p className="mt-4 rounded-lg bg-ice p-3 text-xs text-slate-700">Demo admin: admin@carebridge.demo / admin1234.</p> : <p className="mt-4 rounded-lg bg-ice p-3 text-xs text-slate-700">Admins are provisioned by the project owner. Registration never grants admin access.</p>}
      </Card>
    </div>
  )
}

export function Register() {
  const { t } = useI18n()
  const { register, toast } = useStore()
  const nav = useNavigate()
  const [role, setRole] = useState<'patient' | 'doctor' | 'volunteer'>('patient')
  const [licenseFile, setLicenseFile] = useState<File | null>(null)
  const [v, setV] = useState({ name: '', email: '', password: '', area: AREAS[0], specialty: SPECIALTIES[0], regNo: '', experience: '', about: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const er: Record<string, string> = {}
    if (v.name.trim().length < 2) er.name = 'Enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'Enter a valid email address.'
    if (v.password.length < 8) er.password = 'Use at least 8 characters.'
    if (role === 'doctor') {
      if (v.regNo.trim().length < 4) er.regNo = 'Enter your medical registration number.'
      if (v.experience === '' || Number(v.experience) < 0 || Number(v.experience) > 60) er.experience = 'Enter years of experience (0-60).'
      if (!licenseFile) er.licenseFile = 'Upload a photo or PDF of your medical registration/license.'
      else if (!['application/pdf', 'image/jpeg', 'image/png'].includes(licenseFile.type)) er.licenseFile = 'Choose a PDF, JPG or PNG file.'
      else if (licenseFile.size > 10 * 1024 * 1024) er.licenseFile = 'Choose a file smaller than 10 MB.'
    }
    setErrors(er)
    if (Object.keys(er).length) return
    setBusy(true)
    try {
      const result = await register({ name: v.name, email: v.email, password: v.password, role, area: v.area, specialty: v.specialty, regNo: v.regNo, experience: Number(v.experience) || 0, licenseFile: licenseFile ?? undefined, about: v.about })
      if (result.error || !result.user) return setErrors({ email: result.error ?? 'Could not create account.' })
      toast('success', role === 'doctor' ? 'Application submitted. An admin will review it.' : 'Account created. Welcome to MedBridge.')
      nav(home(role))
    } catch (err) { setErrors({ email: err instanceof Error ? err.message : 'Could not create account.' }) }
    finally { setBusy(false) }
  }

  const roles = [['patient', 'Patient'], ['doctor', 'Doctor'], ['volunteer', 'Volunteer']] as const
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold text-navy">{t('Create your account')}</h1>
      <p className="mb-6 text-slate-600">{t('Choose how you will use MedBridge.')}</p>
      <div role="radiogroup" aria-label="Account type" className="mb-4 grid grid-cols-3 gap-2">
        {roles.map(([r, label]) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${role === r ? 'border-med bg-ice text-navy' : 'border-slate-300 bg-white text-slate-600 hover:border-med'}`}>{t(label)}</button>
        ))}
      </div>
      <Card>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Full name" required error={errors.name}><input className={inputCls} value={v.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" /></Field>
          <Field label="Email" required error={errors.email}><input className={inputCls} type="email" value={v.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" /></Field>
          <Field label="Password" required hint="At least 8 characters." error={errors.password}><input className={inputCls} type="password" value={v.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Area (Pune)" required><select className={inputCls} value={v.area} onChange={(e) => set('area', e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          {role === 'volunteer' && <Field label="Short volunteer profile" required hint="Describe the non-clinical community help you can provide (no private information)."><textarea className={inputCls} rows={3} maxLength={240} value={v.about} onChange={(e) => set('about', e.target.value)} /></Field>}
          {role === 'doctor' && (
            <>
              <Field label="Specialty" required><select className={inputCls} value={v.specialty} onChange={(e) => set('specialty', e.target.value)}>{SPECIALTIES.map((a) => <option key={a}>{a}</option>)}</select></Field>
              <Field label="Medical registration number" required hint="Reviewed by an admin before you can appear in the doctor directory." error={errors.regNo}><input className={inputCls} value={v.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
              <Field label="Medical license document" required hint="PDF, JPG or PNG · up to 10 MB · visible only to admin reviewers" error={errors.licenseFile}><input className={inputCls} type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)} /></Field>
              <Field label="Years of experience" required error={errors.experience}><input className={inputCls} type="number" min={0} max={60} value={v.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your application and license are private to admin reviewers. You will not appear in the directory or receive bookings until approved.</p>
            </>
          )}
          <Button type="submit" className="w-full" loading={busy}>{role === 'doctor' ? 'Submit application' : 'Create account'}</Button>
        </form>
        <p className="mt-4 text-sm text-slate-600">{t('Already registered?')} <Link className="font-semibold text-med underline" to="/login">{t('Sign in')}</Link></p>
      </Card>
    </div>
  )
}
