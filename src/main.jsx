import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppShell } from '@/core/app/AppShell.jsx'
import { declareLayoutSlots } from '@/core/app/slots.js'
import { getRuntime } from '@/core/config/runtime.js'
import { applyTheme } from '@/core/config/theme.js'
import { loadActiveModules } from '@/core/registry'

declareLayoutSlots()

const runtime = getRuntime()
if (runtime.ok) {
  await applyTheme(runtime.value.blueprint.design.theme)
  await loadActiveModules(runtime.value.modules)
  document.title = runtime.value.blueprint.identity.tradeName
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppShell />
  </StrictMode>,
)