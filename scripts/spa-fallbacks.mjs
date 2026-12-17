// Tras `vite build`: copia dist/index.html a dist/<ruta>/index.html para cada ruta estática del sitio EWB,
// de modo que un hosting estático sirva la SPA en /cotizar, /portal, etc. sin tocar test.html ni otros archivos.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const dist = 'dist'
const index = join(dist, 'index.html')
if (!existsSync(index)) throw new Error('dist/index.html no existe: ejecuta vite build primero.')

// Fuente única de rutas: el mapa ROUTES del módulo ewb-site.
const src = readFileSync('src/modules/ewb-site/index.jsx', 'utf8')
const block = src.match(/const ROUTES = \{([\s\S]*?)\}/)?.[1] ?? ''
const routes = [...block.matchAll(/'(\/[^']*)'\s*:/g)].map((m) => m[1]).filter((p) => p !== '/' && !p.includes(':') && !p.includes('*'))

for (const r of routes) {
  const dir = join(dist, r)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), readFileSync(index))
}
console.log(`[spa-fallbacks] ${routes.length} rutas: ${routes.join(', ')}`)
