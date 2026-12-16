/**
 * Datos editables del cliente activo (JSON/YAML sueltos en clients/<slug>/).
 *
 * CAPA FINA DE VITE: el core es el único que lee clients/ (los módulos no
 * pueden importarlo). Un módulo pide `getClientData('content/site.yaml')` y
 * recibe el objeto ya parseado del cliente que se está construyendo
 * (VITE_CLIENT). Cambiar copy o campaña = editar el archivo, cero código.
 */
import { parseYamlOrThrow } from './yaml.js'
import { readClientSlug } from '../config/env.js'

const FILES = import.meta.glob(
  ['/clients/*/*.json', '/clients/*/content/*.{json,yaml}'],
  { eager: true, query: '?raw', import: 'default' }
)

/**
 * @param {string} relPath  Ruta relativa a clients/<slug>/, p. ej. "activeCampaign.json".
 * @returns {object|null}   null si el cliente no tiene ese archivo.
 */
export function getClientData(relPath) {
  const path = `/clients/${readClientSlug()}/${relPath}`
  const raw = FILES[path]
  if (raw === undefined) return null
  return path.endsWith('.json') ? JSON.parse(raw) : parseYamlOrThrow(raw, { source: path })
}
