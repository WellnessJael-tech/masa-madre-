import { useEffect, useState } from 'react'
import { apiBase } from './api.js'

export function EmpleadoPortal({ token }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    fetch(`${apiBase}/api/e/${token}/jobs`).then(async (r) => {
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Enlace inválido.')
      setData(d)
    }).catch((e) => setError(e.message))
  }, [token])

  if (error) return <main className="wrap"><p className="err">{error}</p></main>
  if (!data) return <main className="wrap"><p>Cargando…</p></main>
  return (
    <main className="wrap">
      <h1>Hola, {data.employee.name}</h1>
      <p className="muted">Tus trabajos asignados</p>
      {data.jobs.length === 0 && <p>No tienes trabajos pendientes.</p>}
      {data.jobs.map((j) => (
        <article key={j.id} className="card">
          <h2>#{j.number} · {j.clientName}</h2>
          <p><b>{j.date}</b> {j.time && `· ${j.time}`} · {j.propertyType}</p>
          <p><b>Origen:</b> {j.origin || '—'}</p>
          <p><b>Destino:</b> {j.destination || '—'}</p>
          {j.mapLinks.map((u) => <p key={u}><a href={u} target="_blank" rel="noreferrer">Abrir mapa</a></p>)}
          {j.items.length > 0 && <p><b>Inventario:</b> {j.items.map((i) => `${i.qty} ${i.name}`).join(', ')}</p>}
          {(j.instructions || j.notes) && <p><b>Notas:</b> {j.instructions} {j.notes}</p>}
          <p className="pay">Tu pago: RD$ {Number(j.employeePayDop).toLocaleString('es-DO')}</p>
          {j.phone && <a className="btn" href={`tel:${j.phone}`}>Llamar al cliente</a>}
        </article>
      ))}
    </main>
  )
}
