import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { assertSafeEnvironment } from './core/environment'

try {
  assertSafeEnvironment(window.top, window, globalThis.crypto?.subtle)
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} catch (error) {
  document.getElementById('root')!.textContent =
    error instanceof Error && error.message === 'IFRAME_NOT_ALLOWED'
      ? 'FamilyCare cannot run inside an iframe.'
      : 'FamilyCare requires a browser with Web Crypto support.'
}
