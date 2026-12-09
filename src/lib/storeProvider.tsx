import { lazy, Suspense, type ReactNode } from 'react'
import { DemoStoreProvider } from './store'

const FirebaseStoreProvider = lazy(() => import('./firebaseStore').then((module) => ({ default: module.FirebaseStoreProvider })))
const firebaseConfigured = [
  import.meta.env.VITE_FIREBASE_API_KEY, import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, import.meta.env.VITE_FIREBASE_PROJECT_ID,
  import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, import.meta.env.VITE_FIREBASE_APP_ID,
].every((value) => typeof value === 'string' && value.length > 0)

export function StoreProvider({ children }: { children: ReactNode }) {
  const demoSelected = typeof window !== 'undefined' && localStorage.getItem('carebridge-mode') === 'demo'
  if (!firebaseConfigured || demoSelected) return <DemoStoreProvider firebaseAvailable={firebaseConfigured}>{children}</DemoStoreProvider>
  return <Suspense fallback={<div className="mx-auto max-w-md py-16 text-center text-sm text-slate-600">Starting CareBridge securely…</div>}><FirebaseStoreProvider>{children}</FirebaseStoreProvider></Suspense>
}
