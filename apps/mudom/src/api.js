const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4100').replace(/\/$/, '')
const key = () => sessionStorage.getItem('mudom_admin_key') || ''

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), 'x-admin-key': key() },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'No se pudo completar la solicitud.')
  return data
}
export const setKey = (k) => sessionStorage.setItem('mudom_admin_key', k)
export const hasKey = () => Boolean(key())
export const clearKey = () => sessionStorage.removeItem('mudom_admin_key')
export const apiBase = BASE

/** Comprime/ajusta una imagen en el navegador (sin servicios externos; NO es upscaling IA). */
export function optimizeImage(file, { maxSide = 1280, quality = 0.82, contrast = 1 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      const ctx = c.getContext('2d')
      ctx.filter = `contrast(${contrast})`
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => reject(new Error('Imagen no válida.'))
    img.src = url
  })
}
