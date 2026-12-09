import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { StoreProvider } from './lib/storeProvider'
import { I18nProvider } from './lib/i18n'

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}service-worker.js`).catch((error) => console.error('CareBridge offline support could not start:', error))
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider><StoreProvider><HashRouter><App /></HashRouter></StoreProvider></I18nProvider>
  </StrictMode>,
)
