import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ensureSeeded } from './data/seed'

// Ask the browser not to evict our IndexedDB under storage pressure.
// Purely local; no network.
if (navigator.storage?.persist) {
  navigator.storage.persist().catch(() => {})
}

ensureSeeded()
  .catch((e) => console.error('Seeding failed', e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
