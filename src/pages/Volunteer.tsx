import { useState } from 'react'
import { CircleCheck, HandHeart, MapPin, PlayCircle } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Task } from '../lib/types'
import { Button, Card, Chip, Empty, Field, inputCls, Modal, PageHeader, StatusChip, Timeline } from '../components/ui'
import { useI18n } from '../lib/i18n'

type View = 'available' | 'active' | 'completed'

export default function Volunteer() {
  const { t } = useI18n()
  const { tasks, me, taskAction, toast, ratings } = useStore()
  const [view, setView] = useState<View>('available')
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const mine = tasks.filter((t) => t.volunteerId === me?.id)
  const lists: Record<View, Task[]> = {
    available: tasks.filter((t) => t.status === 'Available'),
    active: mine.filter((t) => ['Assigned', 'In progress'].includes(t.status)),
    completed: mine.filter((t) => t.status === 'Completed'),
  }
  const act = async (t: Task, a: 'accept' | 'start' | 'complete') => {
    setBusy(t.id + a)
    try {
      const e = await taskAction(t.id, a, note.trim() || undefined)
      setBusy(null)
      if (e) return toast('error', e)
      toast('success', a === 'accept' ? 'Task accepted. It moved to Active.' : a === 'start' ? 'Task started.' : 'Task completed. Thank you!')
      setNote('')
      if (a === 'accept') setView('active')
      if (a === 'complete') setView('completed')
    } catch (error) { setBusy(null); toast('error', error instanceof Error ? error.message : 'Could not update task.') }
  }
  const steps = ['Available', 'Assigned', 'In progress', 'Completed']
  const detail = tasks.find((t) => t.id === open)
  const labels: { id: View; label: string }[] = [{ id: 'available', label: 'Available' }, { id: 'active', label: 'Active' }, { id: 'completed', label: 'Completed' }]

  return (
    <div>
      <PageHeader title="Volunteer tasks" subtitle="Practical, non-clinical help. You will never see patient medical records." />
      <Card className="mb-5"><h2 className="font-bold text-navy">{t('My community ratings')}</h2>{ratings.filter((r) => r.targetType === 'volunteer' && r.targetId === me?.id).length ? <div className="mt-2 space-y-2">{ratings.filter((r) => r.targetType === 'volunteer' && r.targetId === me?.id).map((r) => <p key={r.id} className="text-sm text-slate-700">★ {r.rating}/5 · {r.reviewerName}{r.comment ? ` — ${r.comment}` : ''}</p>)}</div> : <p className="mt-1 text-sm text-slate-600">{t('Feedback appears here after patients rate completed tasks.')}</p>}</Card>
      <div className="mb-6 flex gap-2" role="tablist">
        {labels.map((l) => (
          <button key={l.id} role="tab" aria-selected={view === l.id} onClick={() => setView(l.id)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${view === l.id ? 'border-med bg-med text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-med'}`}>
            {t(l.label)}<span className={`rounded-full px-2 text-xs ${view === l.id ? 'bg-white/25' : 'bg-slate-100'}`}>{lists[l.id].length}</span>
          </button>
        ))}
      </div>

      {lists[view].length === 0 ? (
        <Empty icon={HandHeart} title={view === 'available' ? 'No open tasks right now' : view === 'active' ? 'No active tasks' : 'No completed tasks yet'}
          text={view === 'active' ? 'Accept a task from the Available tab to get started.' : 'Check back soon.'} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lists[view].map((t) => (
            <Card key={t.id} hover>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold text-navy">{t.category}</h2><StatusChip status={t.status} />
              </div>
              <p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={16} />{t.area}, Pune</p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-700">{t.details}</p>
              {view !== 'available' && <div className="mt-3"><Timeline steps={steps} current={t.status === 'Completed' ? 4 : steps.indexOf(t.status)} /></div>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => { setOpen(t.id); setNote('') }}>Details</Button>
                {t.status === 'Available' && <Button size="sm" icon={HandHeart} loading={busy === t.id + 'accept'} onClick={() => act(t, 'accept')}>Accept task</Button>}
                {t.status === 'Assigned' && <Button size="sm" icon={PlayCircle} loading={busy === t.id + 'start'} onClick={() => act(t, 'start')}>Start</Button>}
                {t.status === 'In progress' && <Button size="sm" icon={CircleCheck} loading={busy === t.id + 'complete'} onClick={() => act(t, 'complete')}>Mark completed</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!detail} title={detail?.category ?? ''} onClose={() => setOpen(null)}>
        {detail && (
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2"><StatusChip status={detail.status} /><Chip tone="grey" icon={MapPin}>{detail.area}</Chip></div>
            <p className="text-slate-700">{detail.details}</p>
            <p className="text-xs text-slate-500">Requested by {detail.patientName.split(' ')[0]}. Exact address is shared only after acceptance, through the coordinator, in the full version.</p>
            {detail.progressNote && <p className="rounded-lg bg-ice p-2">Latest note: {detail.progressNote}</p>}
            {detail.volunteerId === me?.id && ['Assigned', 'In progress'].includes(detail.status) && (
              <>
                <Field label="Progress note (visible to the patient)"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('e.g. On my way, arriving in 10 minutes')} /></Field>
                <div className="flex gap-2">
                  {detail.status === 'Assigned' && <Button onClick={() => { act(detail, 'start'); setOpen(null) }}>Start task</Button>}
                  {detail.status === 'In progress' && <>
                    <Button variant="secondary" onClick={async () => { if (!note.trim()) return toast('error', 'Write a short note first.'); try { const e = await taskAction(detail.id, 'update', note.trim()); if (e) toast('error', e); else { toast('success', 'Progress update sent.'); setNote('') } } catch { toast('error', 'Could not send the update.') } }}>Send update</Button>
                    <Button onClick={() => { act(detail, 'complete'); setOpen(null) }}>Mark completed</Button>
                  </>}
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
