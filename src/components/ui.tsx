import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { CircleCheck, Info, LoaderCircle, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { useStore } from '../lib/store'
import { useI18n } from '../lib/i18n'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  loading?: boolean
  icon?: LucideIcon
  size?: 'sm' | 'md'
}

export function Button({ variant = 'primary', loading, icon: Icon, size = 'md', children, className = '', disabled, ...rest }: BtnProps) {
  const { t } = useI18n()
  const base = 'interactive-control inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100'
  const sizes = size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm'
  const variants = {
    primary: 'bg-med text-white hover:bg-med-dark shadow-sm',
    secondary: 'bg-white text-navy border border-slate-300 hover:border-med hover:bg-ice',
    danger: 'bg-white text-red-700 border border-red-300 hover:bg-red-50',
    ghost: 'text-navy hover:bg-ice',
  }[variant]
  return (
    <button className={`${base} ${sizes} ${variants} ${className}`} disabled={disabled || loading} aria-busy={loading} {...rest}>
      {loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : Icon ? <Icon size={18} aria-hidden /> : null}
      {typeof children === 'string' ? t(children) : children}
    </button>
  )
}

export function Card({ children, className = '', hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div className={`rounded-2xl border border-violet-100/80 bg-white p-5 shadow-[0_8px_28px_-24px_rgba(35,18,68,0.45)] ${hover ? 'premium-card' : ''} ${className}`}>
      {children}
    </div>
  )
}

const chipColors: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  blue: 'bg-ice text-navy border-blue-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  grey: 'bg-slate-100 text-slate-700 border-slate-200',
}
export function Chip({ tone = 'grey', children, icon: Icon }: { tone?: keyof typeof chipColors; children: ReactNode; icon?: LucideIcon }) {
  const { t } = useI18n()
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${chipColors[tone]}`}>
      {Icon && <Icon size={14} aria-hidden />}
      {typeof children === 'string' ? t(children) : children}
    </span>
  )
}

export function statusTone(s: string): keyof typeof chipColors {
  if (['Confirmed', 'Completed', 'Approved', 'Assistance arranged'].includes(s)) return 'green'
  if (['Cancelled', 'Rejected', 'Suspended', 'No-show', 'Critical', 'Disrupted'].includes(s)) return 'red'
  if (['Requested', 'Pending review', 'Submitted', 'Received', 'Available', 'Urgent', 'Correction requested'].includes(s)) return 'amber'
  return 'blue'
}
export const StatusChip = ({ status }: { status: string }) => { const { t } = useI18n(); return <Chip tone={statusTone(status)}>{t(status)}</Chip> }

export function DemoBanner() {
  const { mode } = useStore()
  const { t } = useI18n()
  const copy = mode === 'demo' ? t('Judge demo: providers, donors, slots and tasks are fictional sample data saved in this browser.') : t('Firebase account: records are shared through Firebase; donor examples and available appointment slots may be sample data.')
  const [heading, ...details] = copy.split(':')
  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs sm:text-sm px-4 py-2 text-center" role="note">
      <strong>{heading}:</strong>{details.join(':')}
    </div>
  )
}

export function Field({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: string; error?: string; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-navy">
        {t(label)} {required && <span className="text-red-600" aria-label={t('required')}>*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{t(hint)}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-medium text-red-700">{t(error)}</span>}
    </label>
  )
}
export const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm transition focus:border-med focus:outline-none focus:ring-2 focus:ring-med/30 disabled:bg-slate-100'

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">{t(title)}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-slate-600">{t(subtitle)}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <Icon size={40} className="mx-auto text-slate-400" aria-hidden />
      <h3 className="mt-3 font-semibold text-navy">{t(title)}</h3>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{t(text)}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} aria-hidden />
}

export function Timeline({ steps, current, failed }: { steps: string[]; current: number; failed?: boolean }) {
  const { t } = useI18n()
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${failed && active ? 'border-red-400 bg-red-50 text-red-700' : done ? 'border-emerald-500 bg-emerald-500 text-white' : active ? 'border-med bg-med text-white' : 'border-slate-300 bg-white text-slate-400'}`}>
              {done ? <CircleCheck size={14} aria-hidden /> : i + 1}
            </span>
            <span className={`text-xs sm:text-sm ${active ? 'font-semibold text-navy' : done ? 'text-slate-700' : 'text-slate-400'}`}>{t(s)}</span>
            {i < steps.length - 1 && <span className="hidden h-px w-4 bg-slate-300 sm:block" aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-4 sm:items-center fade-up" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t(title)} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold text-navy">{t(title)}</h2>
          <button onClick={onClose} aria-label={t('Close dialog')} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => {
        const Icon = t.kind === 'success' ? CircleCheck : t.kind === 'error' ? TriangleAlert : Info
        const color = t.kind === 'success' ? 'border-emerald-300 text-emerald-900' : t.kind === 'error' ? 'border-red-300 text-red-900' : 'border-blue-300 text-navy'
        return (
          <div key={t.id} className={`fade-up flex items-start gap-2 rounded-xl border bg-white p-3 text-sm shadow-lg ${color}`}>
            <Icon size={20} className="mt-0.5 shrink-0" aria-hidden />
            <span className="flex-1">{t.text}</span>
            <button onClick={() => dismissToast(t.id)} aria-label="Dismiss notification"><X size={16} /></button>
          </div>
        )
      })}
    </div>
  )
}

export function EmergencyNote() {
  const { t } = useI18n()
  return (
    <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="note">
      <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
      <p>
        <strong>{t('In an emergency, contact your local emergency services or go to the nearest hospital immediately.')}</strong>{' '}
        {t('MedBridge coordinates access and practical support. It does not diagnose, prescribe, or guarantee outcomes.')}
      </p>
    </div>
  )
}
