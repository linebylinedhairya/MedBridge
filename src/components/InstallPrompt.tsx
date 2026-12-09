import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null)
  const [show, setShow] = useState(false)
  const [iosHelp, setIosHelp] = useState(false)

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) return
    if (sessionStorage.getItem('carebridge-install-dismissed')) return
    const before = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as InstallEvent)
      setShow(true)
    }
    const installed = () => { setShow(false); setInstallEvent(null) }
    window.addEventListener('beforeinstallprompt', before)
    window.addEventListener('appinstalled', installed)
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
    if (isIos) setShow(true)
    return () => { window.removeEventListener('beforeinstallprompt', before); window.removeEventListener('appinstalled', installed) }
  }, [])

  if (!show) return null
  const dismiss = () => { sessionStorage.setItem('carebridge-install-dismissed', '1'); setShow(false); setIosHelp(false) }
  return <>
    <aside className="pop-in fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:bottom-6 sm:right-6" aria-label="Install CareBridge">
      <button onClick={() => installEvent ? void (async () => { try { await installEvent.prompt(); await installEvent.userChoice } finally { setShow(false) } })() : setIosHelp(true)} className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white hover:bg-med">
        <Download size={18} />Install CareBridge
      </button>
      <button onClick={dismiss} aria-label="Hide install prompt" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
    </aside>
    {iosHelp && <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-3 sm:items-center" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setIosHelp(false) }}>
      <section role="dialog" aria-modal="true" aria-labelledby="install-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3"><div><h2 id="install-title" className="text-lg font-bold text-navy">Add CareBridge to your device</h2><p className="mt-2 text-sm text-slate-700">In Safari, tap <strong>Share</strong>, then choose <strong>Add to Home Screen</strong>.</p></div><button onClick={() => setIosHelp(false)} aria-label="Close instructions" className="rounded-lg p-2 hover:bg-slate-100"><X size={20} /></button></div>
        <button className="mt-4 w-full rounded-lg bg-med px-4 py-2.5 font-semibold text-white" onClick={dismiss}>Got it</button>
      </section>
    </div>}
  </>
}
