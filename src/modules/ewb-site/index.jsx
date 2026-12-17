import { registerRoute } from '@/core/routes'
import { setSiteConfig } from './state.js'
import { HomePage } from './pages/HomePage.jsx'
import { ServiciosPage } from './pages/ServiciosPage.jsx'
import { PlanesPage } from './pages/PlanesPage.jsx'
import { CampanaPage } from './pages/CampanaPage.jsx'
import { NosotrosPage } from './pages/NosotrosPage.jsx'
import { LegalSlaPage } from './pages/LegalSlaPage.jsx'
import { PortalPage } from './pages/PortalPage.jsx'
import { CotizarPage } from './pages/CotizarPage.jsx'

const ROUTES = {
  '/': HomePage,
  '/servicios': ServiciosPage,
  '/planes': PlanesPage,
  '/campana': CampanaPage,
  '/nosotros': NosotrosPage,
  '/legal': LegalSlaPage,
  '/portal': PortalPage,
  '/cotizar': CotizarPage,
}

/** Ejecutado una vez en el arranque (core/registry/load.js) con la config validada. */
export function register(config) {
  setSiteConfig(config)
  for (const [path, Component] of Object.entries(ROUTES)) {
    registerRoute({ path, moduleId: 'ewb-site', Component })
  }
}




