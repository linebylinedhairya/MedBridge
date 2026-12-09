import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, BadgeCheck, CalendarDays, ClipboardList, Droplet, HandHeart, HeartPulse, House, LogOut, Menu, Search, Moon, Sun,
  ShieldCheck, Stethoscope, UserRound, Users, X, Hospital, MessageCircle, type LucideIcon,
} from 'lucide-react'
import { useStore } from '../lib/store'
import type { Role } from '../lib/types'
import { DemoBanner, Toasts } from './ui'
import InstallPrompt from './InstallPrompt'
import GuidedTour from './GuidedTour'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import { ADMIN_CONTACT_EMAIL } from '../lib/contact'

interface NavItem { to: string; label: string; icon: LucideIcon }
const navKey: Record<string, string> = { Dashboard: 'dashboard', Explore: 'explore', Volunteers: 'volunteers', Appointments: 'appointments', Transport: 'transport', 'Get help': 'getHelp', Tasks: 'tasks', Verification: 'verification' }
const navText = (label: string, t: (key: string) => string) => t(navKey[label] ?? label)

const quickNavFor = (role: Role | undefined): NavItem[] => {
  const all = navFor(role)
  const preferred = role === 'patient' ? ['/patient/dashboard', '/explore', '/appointments', '/assistance', '/messages']
    : role === 'doctor' ? ['/doctor/dashboard', '/doctor/verification', '/messages']
    : role === 'volunteer' ? ['/volunteer/dashboard', '/volunteers', '/explore']
        : ['/explore', '/assistance', '/volunteers', '/volunteer/dashboard']
  return preferred.map((path) => all.find((item) => item.to === path)).filter((item): item is NavItem => Boolean(item))
}

const navFor = (role: Role | undefined): NavItem[] => {
  const pub: NavItem[] = [{ to: '/explore', label: 'Explore', icon: Search }]
  if (role === 'patient') return [
    { to: '/patient/dashboard', label: 'Dashboard', icon: House },
    ...pub,
    { to: '/volunteers', label: 'Volunteers', icon: HandHeart },
    { to: '/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/messages', label: 'Doctor chats', icon: MessageCircle },
    { to: '/transport', label: 'Transport', icon: Hospital },
    { to: '/assistance', label: 'Get help', icon: HeartPulse },
  ]
  if (role === 'volunteer') return [{ to: '/volunteer/dashboard', label: 'Tasks', icon: HandHeart }, { to: '/volunteers', label: 'Volunteers', icon: Users }, ...pub]
  if (role === 'doctor') return [
    { to: '/doctor/dashboard', label: 'Appointments', icon: CalendarDays },
    { to: '/doctor/verification', label: 'Verification', icon: BadgeCheck },
    { to: '/messages', label: 'Patient chats', icon: MessageCircle },
  ]
  return [
    ...pub,
    { to: '/volunteers', label: 'Volunteers', icon: HandHeart },
    { to: '/assistance', label: 'Get help', icon: HeartPulse },
    { to: '/volunteer/dashboard', label: 'Volunteer', icon: HandHeart },
  ]
}

function useOutside(ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', h)
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [ref, close])
}

function NotificationMenu() {
  const { notices, me, markNoticesRead } = useStore()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  const mine = notices.filter((n) => n.userId === me?.id)
  const unread = mine.filter((n) => !n.read).length
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => { setOpen(!open); if (!open) markNoticesRead() }} aria-label={`Notifications, ${unread} unread`} aria-expanded={open} className="relative rounded-lg p-2 text-navy hover:bg-ice">
        <Bell size={22} />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="fade-up absolute right-0 z-40 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('notifications')}</p>
          {mine.length === 0 ? <p className="px-2 py-4 text-sm text-slate-500">{t('caughtUp')}</p> : (
            <ul className="max-h-72 overflow-auto">
              {mine.slice(0, 8).map((n) => (
                <li key={n.id} className="rounded-lg px-2 py-2 text-sm hover:bg-slate-50">
                  {n.text}<span className="block text-xs text-slate-400">{new Date(n.at).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const { me, mode, logout, resetDemo, switchMode, firebaseAvailable } = useStore()
  const { t, largeText, setLargeText } = useI18n()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useOutside(ref, () => setOpen(false))
  if (!me) return null
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('profile')} className="flex items-center gap-2 rounded-lg p-1.5 pr-2 text-navy hover:bg-ice">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-med text-white"><UserRound size={18} /></span>
        <span className="hidden max-w-32 truncate text-sm font-semibold md:block">{me.name}</span>
      </button>
      {open && (
        <div className="fade-up absolute right-0 z-40 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="border-b border-slate-100 px-2 pb-2">
            <p className="truncate text-sm font-semibold text-navy">{me.name}</p>
            <p className="text-xs capitalize text-slate-500">{me.role} account</p>
          </div>
          <label className="mt-2 flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm text-slate-700"><span>{t('largeText')}</span><input type="checkbox" checked={largeText} onChange={(event) => setLargeText(event.target.checked)} aria-label={t('largeText')} /></label>
          {mode === 'demo' && <button onClick={() => { if (window.confirm('Reset the fictional judge data for this browser? Your demo role will stay signed in.')) resetDemo(); setOpen(false) }} className="mt-1 w-full rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">Reset demo data</button>}
          {firebaseAvailable && <button onClick={() => switchMode(mode === 'demo' ? 'firebase' : 'demo')} className="mt-1 w-full rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">{mode === 'demo' ? 'Use Firebase account' : 'Switch to Judge Demo'}</button>}
          <button onClick={() => { logout(); setOpen(false); nav('/') }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-red-700 hover:bg-red-50"><LogOut size={18} />Sign out</button>
        </div>
      )}
    </div>
  )
}

export function Shell() {
  const { me } = useStore()
  const { t, language, setLanguage } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => setMenu(false), [loc.pathname])
  const items = navFor(me?.role)
  const quickItems = quickNavFor(me?.role)
  const link = ({ isActive }: { isActive: boolean }) =>
    `interactive-control flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-ice text-navy' : 'text-slate-600 hover:bg-violet-50 hover:text-navy'}`
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/" className="interactive-control flex items-center gap-2 rounded-xl text-navy">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-800 via-violet-600 to-teal text-white shadow-md shadow-violet-900/25"><HeartPulse size={22} /></span>
            <span className="text-lg font-bold">MedBridge</span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Main">
            {items.map((i) => <NavLink key={i.to} to={i.to} className={link}><i.icon size={18} />{navText(i.label, t)}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')} title={theme === 'dark' ? t('Light mode') : t('Dark mode')} className="rounded-lg p-2 text-navy hover:bg-ice">
              {theme === 'dark' ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
            </button>
            <label className="sr-only" htmlFor="carebridge-language">{t('language')}</label>
            <select id="carebridge-language" value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'hi' | 'mr')} className="interactive-control rounded-lg border border-violet-100 bg-white px-2 py-2 text-xs font-semibold text-navy" aria-label={t('language')}>
              <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option>
            </select>
            {me ? (<><NotificationMenu /><ProfileMenu /></>) : (
              <>
                <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-navy hover:bg-ice">{t('signIn')}</Link>
                <Link to="/register" className="hidden rounded-lg bg-med px-3 py-2 text-sm font-semibold text-white hover:bg-med-dark sm:block">{t('createAccount')}</Link>
              </>
            )}
            <button className="rounded-lg p-2 text-navy hover:bg-ice md:hidden" onClick={() => setMenu(!menu)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="fade-up border-t border-slate-100 bg-white px-4 py-2 md:hidden" aria-label="Mobile">
            {items.map((i) => <NavLink key={i.to} to={i.to} className={link}><i.icon size={20} />{navText(i.label, t)}</NavLink>)}
          </nav>
        )}
      </header>
      <a href="#main-content" className="sr-only z-50 rounded bg-white p-3 text-navy focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-24 fade-up md:pb-8" key={loc.pathname}><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-violet-100 bg-white/95 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-20px_rgba(35,18,68,.45)] backdrop-blur md:hidden" aria-label="Quick navigation">
        <div className="mx-auto grid max-w-lg gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(quickItems.length, 1)}, minmax(0, 1fr))` }}>
          {quickItems.map((item) => <NavLink key={item.to} to={item.to} aria-label={navText(item.label, t)} className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors ${isActive ? 'bg-ice text-med' : 'text-slate-600 hover:bg-violet-50'}`}><item.icon size={19} aria-hidden /><span className="max-w-full truncate">{navText(item.label, t)}</span></NavLink>)}
        </div>
      </nav>
      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">
        <p>MedBridge hackathon demo · Pune, Maharashtra · Sample data only · Not a medical service. Does not diagnose or prescribe.</p>
        <p className="mt-2">Admin support: <a className="font-semibold text-med underline" href={`mailto:${ADMIN_CONTACT_EMAIL}`}>{ADMIN_CONTACT_EMAIL}</a></p>
      </footer>
      <Toasts />
      <InstallPrompt />
      <GuidedTour />
    </div>
  )
}

const adminNav: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: House },
  { to: '/admin/response', label: 'Response center', icon: HeartPulse },
  { to: '/admin/doctor-verification', label: 'Doctor verification', icon: BadgeCheck },
  { to: '/admin/donor-verification', label: 'Blood donor review', icon: Droplet },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/providers', label: 'Providers', icon: Hospital },
  { to: '/admin/requests', label: 'Requests', icon: ClipboardList },
  { to: '/admin/audit-logs', label: 'Audit logs', icon: Stethoscope },
]

export function AdminShell() {
  const { logout } = useStore()
  const { language, setLanguage, largeText, setLargeText, t } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const nav = useNavigate()
  const link = ({ isActive }: { isActive: boolean }) =>
    `interactive-control flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-navy' : 'text-violet-100 hover:bg-white/10'}`
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="bg-navy p-3 md:w-60 md:p-4">
          <div className="mb-3 flex items-center gap-2 px-2 text-white md:mb-6">
            <ShieldCheck size={24} /><span className="font-bold">MedBridge Admin</span>
            <button onClick={() => { logout(); nav('/admin/login') }} aria-label="Sign out" className="ml-auto rounded-lg p-2 text-blue-100 hover:bg-white/10 md:hidden"><LogOut size={20} /></button>
          </div>
          <label className="mb-3 block px-2 text-xs text-blue-100">{t('Language')}<select value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'hi' | 'mr')} className="mt-1 w-full rounded-lg border border-white/20 bg-white p-2 text-sm text-navy"><option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option></select></label>
          <label className="mb-3 flex items-center justify-between gap-2 px-2 text-xs text-blue-100"><span>{t('Larger text')}</span><input type="checkbox" checked={largeText} onChange={(event) => setLargeText(event.target.checked)} aria-label={t('Larger text')} /></label>
          <button type="button" onClick={toggleTheme} className="mb-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-100 hover:bg-white/10" aria-label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')}>
            {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}{theme === 'dark' ? t('Light mode') : t('Dark mode')}
          </button>
          <nav className="grid grid-cols-2 gap-1 md:flex md:flex-col" aria-label="Admin">
            {adminNav.map((i) => <NavLink key={i.to} to={i.to} className={link}><i.icon className="shrink-0" size={18} /><span>{t(i.label)}</span></NavLink>)}
          </nav>
          <button onClick={() => { logout(); nav('/admin/login') }} className="mt-6 hidden w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-100 hover:bg-white/10 md:flex"><LogOut size={18} />{t('Sign out')}</button>
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-8 fade-up"><Outlet /></main>
      </div>
      <Toasts />
      <InstallPrompt />
      <GuidedTour />
    </div>
  )
}

/** Client-side guard for the demo only. Production must enforce roles with Security Rules + custom claims. */
export function Protected({ roles, children, admin }: { roles: Role[]; children: ReactNode; admin?: boolean }) {
  const { me, ready } = useStore()
  const loc = useLocation()
  if (!ready) return <div className="mx-auto max-w-md py-16 text-center text-sm text-slate-600" role="status">Loading your secure session…</div>
  if (!me) return <Navigate to={admin ? '/admin/login' : '/login'} state={{ from: loc.pathname }} replace />
  if (!roles.includes(me.role)) return <Navigate to={home(me.role)} replace />
  return <>{children}</>
}

export const home = (r: Role) => ({ patient: '/patient/dashboard', doctor: '/doctor/dashboard', volunteer: '/volunteer/dashboard', admin: '/admin/dashboard' }[r])
