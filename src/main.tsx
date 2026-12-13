import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import './index.css'
import { App } from './App'
import './workspace-theme.css'
import './dark-theme.css'
import './features/editor/notation-colors.css'
import './mellow-theme.css'
import './workspace-layout.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Vercel serves /_vercel/insights/script.js only for projects with Web Analytics enabled, so skip it in local dev. */}
    {import.meta.env.PROD ? <Analytics /> : null}
  </StrictMode>,
)

