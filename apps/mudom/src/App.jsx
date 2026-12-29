import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, setKey, hasKey, clearKey, optimizeImage } from './api.js'
import { parseClientReply, questionTemplate } from './parser.js'

const STATUSES = ['COTIZANDO', 'COTIZADO', 'AGENDADO', 'COMPLETADO']
const dop = (n) => `RD$ ${Math.round(Number(n) || 0).toLocaleString('es-DO')}`
const copy = (t) => navigator.clipboard?.writeText(t)
const defaultSections = () => [
  { id: 'transporte', title: 'Transporte', items: [{ concept: 'Camión y traslado', qty: 1, unitDop: 0 }] },
  { id: 'personal', title: 'Personal', items: [{ concept: 'Ayudantes', qty: 2, unitDop: 0 }] },
  { id: 'embalaje', title: 'Embalaje', items: [{ concept: 'Cajas y protección', qty: 1, unitDop: 0 }] },
  { id: 'extra', title: 'Extra / Pisos', items: [{ concept: 'Escaleras / pisos adicionales', qty: 0, unitDop: 0 }] },
]

export function App() {
  const [authed, setAuthed] = useState(hasKey())
  const [tab, setTab] = useState('servicios')
  const [pub, setPub] = useState({ businessName: 'MUDOM', logo: '', phone: '' })
  const [selected, setSelected] = useState(null) // servicio abierto en el editor de cotización
  const [draft, setDraft] = useState(null) // datos del extractor para crear servicio

  useEffect(() => { api('/public/settings').then(setPub).catch(() => {}) }, [authed])

  if (!authed) return <Login onOk={() => setAuthed(true)} name={pub.businessName} />
  const tabs = [['servicios', 'Servicios'], ['extractor', 'Extractor de chat'], ['cotizacion', 'Cotización'], ['plantillas', 'Plantillas'], ['equipo', 'Empleados y pagos'], ['ajustes', 'Ajustes']]
  return (
    <>
      <header className="top">
        <strong>{pub.logo && <img src={pub.logo} alt="" />}{pub.businessName}</strong>
        <nav>{tabs.map(([id, l]) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}</nav>
        <button className="ghost" onClick={() => { clearKey(); setAuthed(false) }}>Salir</button>
      </header>
      <main className="wrap">
        {tab === 'servicios' && <Servicios onQuote={(s) => { setSelected(s); setTab('cotizacion') }} />}
        {tab === 'extractor' && <Extractor onSaved={(s) => { setSelected(s); setTab('cotizacion') }} draft={draft} setDraft={setDraft} />}
        {tab === 'cotizacion' && <Cotizacion service={selected} onChange={setSelected} pub={pub} />}
        {tab === 'plantillas' && <Plantillas />}
        {tab === 'equipo' && <Equipo />}
        {tab === 'ajustes' && <Ajustes onSaved={(s) => setPub((p) => ({ ...p, ...s }))} />}
      </main>
    </>
  )
}

function Login({ onOk, name }) {
  const [k, setK] = useState('')
  const [err, setErr] = useState('')
  const go = async (e) => {
    e.preventDefault(); setKey(k)
    try { await api('/settings'); onOk() } catch (x) { clearKey(); setErr(x.message) }
  }
  return (
    <main className="wrap"><form className="card" onSubmit={go} style={{ maxWidth: 360, margin: '80px auto' }}>
      <h1>{name}</h1><label>Clave de administrador<input type="password" value={k} onChange={(e) => setK(e.target.value)} autoFocus /></label>
      {err && <p className="err">{err}</p>}<button type="submit">Entrar</button>
    </form></main>
  )
}

function Servicios({ onQuote }) {
  const [data, setData] = useState({ services: [], counts: {}, lastMonth: {} })
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [err, setErr] = useState('')
  const load = useCallback(() => api(`/services?q=${encodeURIComponent(q)}`).then(setData).catch((e) => setErr(e.message)), [q])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  const list = data.services.filter((s) => !filter || s.status === filter)
  const move = async (s, status) => { await api(`/services/${s.id}`, { method: 'PUT', body: { status } }); load() }
  return (
    <>
      <div className="grid">
        {STATUSES.map((st) => <button key={st} className={filter === st ? '' : 'ghost'} onClick={() => setFilter(filter === st ? '' : st)}>{st} · {data.counts[st] ?? 0}</button>)}
        <div className="card" style={{ margin: 0 }}><b>Último mes</b><br />{data.lastMonth.completed ?? 0} completados · {dop(data.lastMonth.totalDop)}</div>
      </div>
      <input placeholder="Buscar por cliente, teléfono, fecha o dirección…" value={q} onChange={(e) => setQ(e.target.value)} style={{ margin: '10px 0' }} />
      {err && <p className="err">{err}</p>}
      {list.map((s) => (
        <div key={s.id} className="card row" style={{ justifyContent: 'space-between' }}>
          <div><b>#{s.number} {s.clientName || 'Sin nombre'}</b> <span className="pill">{s.status}</span><br />
            <span className="muted">{s.phone} · {s.date} {s.time} · {s.origin} → {s.destination} · {dop(s.totalDop)}</span></div>
          <div className="row">
            <select value={s.status} onChange={(e) => move(s, e.target.value)}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
            <button onClick={() => onQuote(s)}>Cotizar / editar</button>
          </div>
        </div>
      ))}
      {list.length === 0 && <p className="muted">Sin servicios. Crea uno desde el Extractor de chat.</p>}
    </>
  )
}

function Extractor({ onSaved, draft, setDraft }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const analyze = () => setDraft(parseClientReply(text))
  const set = (k, v) => setDraft((d) => ({ ...d, fields: { ...d.fields, [k]: v } }))
  const save = async () => {
    try { const s = await api('/services', { method: 'POST', body: { ...draft.fields, status: 'COTIZANDO', sections: defaultSections() } }); setDraft(null); setText(''); onSaved(s) } catch (e) { setMsg(e.message) }
  }
  const f = draft?.fields
  return (
    <>
      <div className="card"><h3>1. Envía estas preguntas al cliente</h3><pre style={{ whiteSpace: 'pre-wrap' }}>{questionTemplate()}</pre><button onClick={() => copy(questionTemplate())}>Copiar preguntas</button></div>
      <div className="card"><h3>2. Pega aquí su respuesta</h3><textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} /><button onClick={analyze}>Detectar datos</button></div>
      {f && (
        <div className="card"><h3>3. Revisa y corrige</h3>
          {draft.missing.length > 0 && <p className="err">Faltan o no se detectaron: {draft.missing.join(', ')}</p>}
          <div className="grid">
            {[['clientName', 'Nombre'], ['phone', 'Teléfono'], ['origin', 'Origen'], ['destination', 'Destino'], ['date', 'Fecha (AAAA-MM-DD)'], ['time', 'Hora (HH:MM)'], ['propertyType', 'Tipo de inmueble']].map(([k, l]) => <label key={k}>{l}<input value={f[k] || ''} onChange={(e) => set(k, e.target.value)} /></label>)}
          </div>
          <label>Links de mapa (uno por línea)<textarea rows={2} value={(f.mapLinks || []).join('\n')} onChange={(e) => set('mapLinks', e.target.value.split('\n').filter(Boolean))} /></label>
          <label>Inventario (nombre x cantidad, separados por coma)<input value={(f.items || []).map((i) => `${i.name} x${i.qty}`).join(', ')} onChange={(e) => set('items', e.target.value.split(',').map((p) => p.trim()).filter(Boolean).map((p) => { const m = p.match(/^(.*?)\s*x\s*(\d+)$/i); return { name: (m ? m[1] : p), qty: m ? Number(m[2]) : 1 } }))} /></label>
          <label>Notas<textarea rows={2} value={f.notes || ''} onChange={(e) => set('notes', e.target.value)} /></label>
          {msg && <p className="err">{msg}</p>}<button onClick={save}>Guardar y cotizar</button>
        </div>
      )}
    </>
  )
}

function Cotizacion({ service, onChange, pub }) {
  const [s, setS] = useState(service)
  const [msg, setMsg] = useState('')
  const [settings, setSettings] = useState({})
  useEffect(() => { setS(service ? { ...service, sections: service.sections?.length ? service.sections : defaultSections() } : null) }, [service])
  useEffect(() => { api('/settings').then(setSettings).catch(() => {}) }, [])
  const total = useMemo(() => (s?.sections || []).reduce((a, sec) => a + sec.items.reduce((x, i) => x + i.qty * i.unitDop, 0), 0), [s])
  if (!s) return <p className="muted">Abre un servicio desde “Servicios” o crea uno con el Extractor.</p>
  const upd = (fn) => setS((cur) => { const next = { ...cur, sections: fn(cur.sections.map((x) => ({ ...x, items: [...x.items] }))) }; return next })
  const save = async () => { try { const r = await api(`/services/${s.id}`, { method: 'PUT', body: { ...s, status: s.status === 'COTIZANDO' ? 'COTIZADO' : s.status } }); onChange(r); setMsg('Guardado.') } catch (e) { setMsg(e.message) } }
  const move = (i, d) => upd((secs) => { const j = i + d; if (j < 0 || j >= secs.length) return secs;[secs[i], secs[j]] = [secs[j], secs[i]]; return secs })
  return (
    <>
      <div className="row no-print"><button onClick={save}>Guardar</button><button className="ghost" onClick={() => window.print()}>Imprimir / Guardar PDF</button>
        <button className="ghost" onClick={() => upd((secs) => [...secs, { id: `s${Date.now()}`, title: 'Nueva sección', items: [{ concept: '', qty: 1, unitDop: 0 }] }])}>+ Sección</button>{msg && <span className="ok">{msg}</span>}</div>
      <div className="quote card">
        <div className="qhead"><div><h1 style={{ margin: 0 }}>{pub.logo && <img src={pub.logo} alt="" style={{ height: 36, marginRight: 8 }} />}{pub.businessName}</h1><div className="muted">{pub.phone}</div></div>
          <div style={{ textAlign: 'right' }}><b>COTIZACIÓN #{s.number}</b><br />{new Date().toLocaleDateString('es-DO')}</div></div>
        <p><b>Cliente:</b> {s.clientName} · {s.phone}<br /><b>Fecha del servicio:</b> {s.date} {s.time}<br /><b>Origen:</b> {s.origin}<br /><b>Destino:</b> {s.destination}</p>
        {s.items?.length > 0 && <p><b>Inventario:</b> {s.items.map((i) => `${i.qty} ${i.name}`).join(', ')}</p>}
        {s.sections.map((sec, i) => (
          <section key={sec.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h3><input value={sec.title} onChange={(e) => upd((x) => { x[i].title = e.target.value; return x })} style={{ fontWeight: 700 }} /></h3>
              <span className="no-print"><button className="ghost" onClick={() => move(i, -1)}>↑</button> <button className="ghost" onClick={() => move(i, 1)}>↓</button> <button className="warn" onClick={() => upd((x) => x.filter((_, k) => k !== i))}>Quitar</button></span>
            </div>
            <table><thead><tr><th>Concepto</th><th style={{ width: 70 }}>Cant.</th><th style={{ width: 110 }}>Precio</th><th style={{ width: 110 }}>Subtotal</th><th className="no-print" /></tr></thead><tbody>
              {sec.items.map((it, k) => (
                <tr key={k}>
                  <td><input value={it.concept} onChange={(e) => upd((x) => { x[i].items[k] = { ...it, concept: e.target.value }; return x })} /></td>
                  <td><input type="number" value={it.qty} onChange={(e) => upd((x) => { x[i].items[k] = { ...it, qty: Number(e.target.value) }; return x })} /></td>
                  <td><input type="number" value={it.unitDop} onChange={(e) => upd((x) => { x[i].items[k] = { ...it, unitDop: Number(e.target.value) }; return x })} /></td>
                  <td>{dop(it.qty * it.unitDop)}</td>
                  <td className="no-print"><button className="ghost" onClick={() => upd((x) => { x[i].items = x[i].items.filter((_, z) => z !== k); return x })}>×</button></td>
                </tr>
              ))}
            </tbody></table>
            <button className="ghost no-print" onClick={() => upd((x) => { x[i].items.push({ concept: '', qty: 1, unitDop: 0 }); return x })}>+ Ítem</button>
          </section>
        ))}
        <div className="total">TOTAL: {dop(total)}</div>
        {settings.bankAccounts && <p className="muted" style={{ whiteSpace: 'pre-wrap' }}><b>Cuentas:</b> {settings.bankAccounts}</p>}
        {settings.conditions && <p className="muted">{settings.conditions}</p>}
      </div>
    </>
  )
}

function Plantillas() {
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  const load = () => api('/templates').then(setList).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])
  const patch = (id, d) => setList((l) => l.map((t) => (t.id === id ? { ...t, ...d } : t)))
  const save = async (t) => { try { await api(`/templates/${t.id}`, { method: 'PUT', body: t }); load() } catch (e) { setErr(e.message) } }
  const [contrast, setContrast] = useState(1)
  const pick = async (t, file) => { if (file) patch(t.id, { image: await optimizeImage(file, { contrast }) }) }
  return (
    <>
      <p className="muted">Las imágenes se ajustan en tu navegador (tamaño, compresión y contraste). No se reescalan con IA.</p>
      {err && <p className="err">{err}</p>}
      <button onClick={async () => { await api('/templates', { method: 'POST', body: { title: 'Nueva plantilla' } }); load() }}>+ Plantilla</button>
      {list.map((t) => (
        <div key={t.id} className="card">
          <input value={t.title} onChange={(e) => patch(t.id, { title: e.target.value })} style={{ fontWeight: 700 }} />
          <textarea rows={4} value={t.body} onChange={(e) => patch(t.id, { body: e.target.value })} style={{ marginTop: 8 }} />
          {t.image && <img src={t.image} alt="" style={{ maxWidth: 220, display: 'block', margin: '8px 0' }} />}
          <div className="row">
            <input type="file" accept="image/*" onChange={(e) => pick(t, e.target.files[0])} style={{ width: 'auto' }} />
            <label style={{ margin: 0 }}>Contraste <select value={contrast} onChange={(e) => setContrast(Number(e.target.value))} style={{ width: 'auto' }}><option value={1}>Normal</option><option value={1.15}>Medio</option><option value={1.3}>Alto</option></select></label>
            <button onClick={() => save(t)}>Guardar</button>
            <button className="ghost" onClick={() => copy(t.body)}>Copiar texto</button>
            {t.image && <button className="ghost" onClick={() => patch(t.id, { image: '' })}>Quitar imagen</button>}
            <button className="warn" onClick={async () => { await api(`/templates/${t.id}`, { method: 'DELETE' }); load() }}>Eliminar</button>
          </div>
        </div>
      ))}
    </>
  )
}

function Equipo() {
  const [emps, setEmps] = useState([])
  const [services, setServices] = useState([])
  const [pay, setPay] = useState([])
  const [form, setForm] = useState({ name: '', phone: '' })
  const [asg, setAsg] = useState({ serviceId: '', employeeId: '', employeePayDop: '', instructions: '' })
  const [err, setErr] = useState('')
  const load = useCallback(async () => {
    try { const [e, s, p] = await Promise.all([api('/employees'), api('/services'), api('/payroll')]); setEmps(e); setServices(s.services); setPay(p) } catch (x) { setErr(x.message) }
  }, [])
  useEffect(() => { load() }, [load])
  const link = (t) => `${window.location.origin}/empleado/${t}`
  return (
    <>
      {err && <p className="err">{err}</p>}
      <div className="card"><h3>Empleados</h3>
        <div className="row"><input placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /><button onClick={async () => { await api('/employees', { method: 'POST', body: form }); setForm({ name: '', phone: '' }); load() }}>Agregar</button></div>
        <table><tbody>{emps.map((e) => (
          <tr key={e.id}><td><b>{e.name}</b><br /><span className="muted">{e.phone}</span></td><td>{e.jobs} trabajos · pendiente <b>{dop(e.pendingDop)}</b> · pagado {dop(e.paidDop)}</td>
            <td className="row"><button className="ghost" onClick={() => copy(link(e.token))}>Copiar enlace</button><button className="ghost" onClick={async () => { await api(`/employees/${e.id}`, { method: 'PUT', body: { name: e.name, phone: e.phone, regenerateToken: true } }); load() }}>Nuevo enlace</button><button className="warn" onClick={async () => { await api(`/employees/${e.id}`, { method: 'DELETE' }); load() }}>×</button></td></tr>
        ))}</tbody></table>
      </div>
      <div className="card"><h3>Asignar servicio</h3>
        <div className="grid">
          <select value={asg.serviceId} onChange={(e) => setAsg({ ...asg, serviceId: e.target.value })}><option value="">Servicio…</option>{services.filter((s) => s.status !== 'COMPLETADO').map((s) => <option key={s.id} value={s.id}>#{s.number} {s.clientName} {s.date}</option>)}</select>
          <select value={asg.employeeId} onChange={(e) => setAsg({ ...asg, employeeId: e.target.value })}><option value="">Empleado…</option>{emps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
          <input type="number" placeholder="Pago al empleado RD$" value={asg.employeePayDop} onChange={(e) => setAsg({ ...asg, employeePayDop: e.target.value })} />
          <input placeholder="Notas operativas" value={asg.instructions} onChange={(e) => setAsg({ ...asg, instructions: e.target.value })} />
        </div>
        <button onClick={async () => { try { await api('/assignments', { method: 'POST', body: asg }); setAsg({ serviceId: '', employeeId: '', employeePayDop: '', instructions: '' }); load() } catch (x) { setErr(x.message) } }}>Asignar</button>
      </div>
      <div className="card"><h3>Nómina por servicio</h3>
        <table><thead><tr><th>Empleado</th><th>Servicio</th><th>Fecha</th><th>Pago</th><th /></tr></thead><tbody>{pay.map((p) => (
          <tr key={p.id}><td>{p.employee}</td><td>{p.service}</td><td>{p.date}</td><td>{dop(p.employeePayDop)}</td>
            <td><button className={p.paid ? 'ghost' : ''} onClick={async () => { await api(`/assignments/${p.id}`, { method: 'PUT', body: { paid: !p.paid } }); load() }}>{p.paid ? 'Pagado ✓ (deshacer)' : 'Marcar pagado'}</button></td></tr>
        ))}</tbody></table>
      </div>
    </>
  )
}

function Ajustes({ onSaved }) {
  const [s, setS] = useState(null)
  const [msg, setMsg] = useState('')
  useEffect(() => { api('/settings').then(setS).catch((e) => setMsg(e.message)) }, [])
  if (!s) return <p>{msg || 'Cargando…'}</p>
  const set = (k, v) => setS({ ...s, [k]: v })
  const save = async () => { try { const r = await api('/settings', { method: 'PUT', body: s }); setS(r); onSaved(r); setMsg('Guardado. El nuevo número se usa de inmediato en toda la app.') } catch (e) { setMsg(e.message) } }
  return (
    <div className="card">
      <label>Nombre comercial<input value={s.businessName} onChange={(e) => set('businessName', e.target.value)} /></label>
      <label>Teléfono / WhatsApp oficial<input value={s.phone} onChange={(e) => set('phone', e.target.value)} /></label>
      <label>Logo<input type="file" accept="image/*" onChange={async (e) => e.target.files[0] && set('logo', await optimizeImage(e.target.files[0], { maxSide: 400 }))} /></label>
      {s.logo && <img src={s.logo} alt="" style={{ height: 48 }} />}
      <label>Cuentas bancarias (texto para cotizaciones)<textarea rows={4} value={s.bankAccounts} onChange={(e) => set('bankAccounts', e.target.value)} /></label>
      <label>Condiciones generales<textarea rows={3} value={s.conditions} onChange={(e) => set('conditions', e.target.value)} /></label>
      {msg && <p className="ok">{msg}</p>}<button onClick={save}>Guardar</button>
    </div>
  )
}
