import { useState } from 'react'
import { Star } from 'lucide-react'
import { Button, Field, inputCls } from './ui'

export default function RatingForm({ title = 'Rate your experience', onSubmit }: { title?: string; onSubmit: (rating: number, comment: string) => Promise<void> }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  if (done) return <p className="mt-3 text-sm font-semibold text-emerald-800">Thanks for sharing your feedback.</p>
  return <form className="mt-4 space-y-2" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(''); try { await onSubmit(rating, comment.trim()); setDone(true) } catch (e) { setError(e instanceof Error ? e.message : 'Could not submit rating.') } finally { setBusy(false) } }}>
    <p className="text-sm font-semibold text-navy">{title}</p>
    <div className="flex gap-1" role="radiogroup" aria-label="Rating out of five">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className="rounded-md p-1"><Star size={21} className={n <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'} /></button>)}</div>
    <Field label="Comment (optional)"><textarea className={inputCls} rows={2} maxLength={400} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
    {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
    <Button size="sm" loading={busy}>Send rating</Button>
  </form>
}
