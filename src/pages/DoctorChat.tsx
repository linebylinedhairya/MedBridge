import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, Send } from 'lucide-react'
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { useStore } from '../lib/store'
import type { DoctorChat, DoctorChatMessage } from '../lib/types'
import { firestore } from '../lib/firebase'
import { Button, Card, Empty, inputCls, PageHeader } from '../components/ui'

export function DoctorInboxPage() {
  const { me, mode } = useStore()
  const [chats, setChats] = useState<DoctorChat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!me || mode !== 'firebase' || !firestore) { setLoading(false); return }
    setLoading(true)
    setError('')
    const q = query(collection(firestore, 'doctorChats'), where('participantIds', 'array-contains', me.id))
    return onSnapshot(q, (snapshot) => {
      setChats(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as DoctorChat).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)))
      setLoading(false)
    }, () => { setError('Could not load your private chats.'); setLoading(false) })
  }, [me?.id, mode])

  return <div>
    <PageHeader title={me?.role === 'doctor' ? 'Patient chats' : 'Doctor chats'} subtitle="Your private conversations with doctors and patients." />
    <Card className="mb-5 border-violet-100 bg-ice text-sm text-slate-700">
      Only the patient and assigned doctor can open a chat in MedBridge. Firebase encrypts stored messages in transit and at rest, but this is not end-to-end encryption and Firebase project admins may access stored records. Do not use this chat for emergencies.
    </Card>
    {mode !== 'firebase' ? <Card><p className="text-sm text-slate-600">Private chats are available when you sign in with a Firebase account.</p></Card>
      : loading ? <Card><p className="text-sm text-slate-600">Loading chats…</p></Card>
        : error ? <Card><p role="alert" className="text-sm text-red-700">{error}</p></Card>
          : chats.length === 0 ? <Empty icon={MessageCircle} title="No private chats yet" text={me?.role === 'patient' ? 'Open a verified doctor’s profile and choose Message doctor privately to start a chat.' : 'Patient conversations will appear here when they message you.'} action={me?.role === 'patient' ? <Link to="/explore"><Button variant="secondary">Find a doctor</Button></Link> : undefined} />
            : <div className="space-y-3">{chats.map((chat) => {
              const otherName = me?.role === 'doctor' ? chat.patientName : chat.providerName
              return <Link key={chat.id} to={`/messages/${chat.id}`} className="block"><Card hover className="flex items-center justify-between gap-3"><span><strong className="block text-navy">{otherName}</strong><span className="text-sm text-slate-600">{chat.providerName}</span></span><span className="shrink-0 text-xs text-slate-500">{new Date(chat.updatedAt).toLocaleString()}</span></Card></Link>
            })}</div>}
  </div>
}

export function DoctorChatPage() {
  const { chatId } = useParams()
  const { me, mode, sendDoctorMessage } = useStore()
  const [chat, setChat] = useState<DoctorChat | null>(null)
  const [messages, setMessages] = useState<DoctorChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sendError, setSendError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setChat(null)
    setMessages([])
    setError('')
    if (!chatId || !me || mode !== 'firebase' || !firestore) { setLoading(false); return }
    setLoading(true)
    return onSnapshot(doc(firestore, 'doctorChats', chatId), (snapshot) => {
      if (!snapshot.exists()) { setError('Chat not found or you do not have access.'); setChat(null) }
      else {
        const data = { ...snapshot.data(), id: snapshot.id } as DoctorChat
        if (!data.participantIds?.includes(me.id)) { setError('Chat not found or you do not have access.'); setChat(null) }
        else { setChat(data); setError('') }
      }
      setLoading(false)
    }, () => { setError('Chat not found or you do not have access.'); setLoading(false) })
  }, [chatId, me?.id, mode])

  useEffect(() => {
    if (!chat || !firestore) return
    const q = query(collection(firestore, 'doctorChats', chat.id, 'messages'), orderBy('createdAt', 'asc'))
    return onSnapshot(q, (snapshot) => setMessages(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as DoctorChatMessage)), () => setSendError('Could not load messages for this chat.'))
  }, [chat?.id])

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (!chat || !draft.trim() || sending) return
    setSending(true)
    setSendError('')
    try { await sendDoctorMessage(chat.id, draft); setDraft('') }
    catch (err) { setSendError(err instanceof Error ? err.message : 'Could not send this message.') }
    finally { setSending(false) }
  }

  if (mode !== 'firebase') return <div><PageHeader title="Private doctor chat" /><Card><p className="text-sm text-slate-600">Sign in with a Firebase account to use private doctor chats.</p></Card></div>
  if (loading) return <div><PageHeader title="Private doctor chat" /><Card><p className="text-sm text-slate-600">Loading chat…</p></Card></div>
  if (error || !chat) return <div><Link to="/messages" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-med"><ArrowLeft size={18} />Back to chats</Link><Card><p role="alert" className="text-sm text-red-700">{error || 'Chat not found or you do not have access.'}</p></Card></div>

  const otherName = me?.role === 'doctor' ? chat.patientName : chat.providerName
  return <div className="mx-auto max-w-3xl">
    <Link to="/messages" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-med"><ArrowLeft size={18} />Back to chats</Link>
    <PageHeader title={otherName} subtitle={chat.providerName} />
    <Card className="mb-4 border-violet-100 bg-ice text-sm text-slate-700">
      Only the patient and assigned doctor can open this chat in MedBridge. Firebase encrypts messages in transit and at rest, but this is not end-to-end encryption; Firebase project admins may access stored records. Do not use this chat for emergencies.
    </Card>
    <Card className="mb-4 min-h-72 space-y-3">
      {messages.length === 0 ? <p className="py-12 text-center text-sm text-slate-500">No messages yet. Say hello to start the conversation.</p> : messages.map((item) => <div key={item.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${item.senderId === me?.id ? 'ml-auto bg-violet-100 text-navy' : 'bg-slate-100 text-slate-800'}`}><p className="mb-1 text-xs font-semibold">{item.senderName}</p><p className="whitespace-pre-wrap break-words text-sm">{item.body}</p><p className="mt-1 text-right text-[11px] opacity-70">{new Date(item.createdAt).toLocaleString()}</p></div>)}
    </Card>
    {sendError && <p role="alert" className="mb-2 text-sm text-red-700">{sendError}</p>}
    <form onSubmit={(event) => void send(event)} className="flex items-end gap-2">
      <label className="sr-only" htmlFor="doctor-chat-message">Message</label>
      <textarea id="doctor-chat-message" className={`${inputCls} min-h-12 flex-1`} rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a private message…" />
      <Button type="submit" icon={Send} disabled={!draft.trim() || sending} loading={sending}>Send</Button>
    </form>
    <p className="mt-2 text-right text-xs text-slate-500">{draft.length}/4,000 characters</p>
  </div>
}
