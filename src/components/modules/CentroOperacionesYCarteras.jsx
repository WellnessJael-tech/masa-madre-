// src/components/modules/CentroOperacionesYCarteras.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon, Briefcase, AlertTriangle,
  Search, Plus, ChevronRight, ArrowLeft,
  ExternalLink, UserCheck, Sparkles, Download, CheckSquare, Square,
  CheckCircle2, Clock, RotateCcw
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const INITIAL_PORTFOLIOS = [
  {
    id: 'CRT-01',
    name: 'Cartera Banca & Finanzas Enterprise',
    team: 'Ciberseguridad & Redes',
    manager: 'Wellington Pérez',
    description: 'Enlaces dedicados de fibra óptica, alta disponibilidad BGP y auditoría continua Ley 53-07.',
    monthlyValueDop: 320000,
    projectsValueDop: 480000,
    clients: [
      {
        id: 'CLI-101',
        name: 'Banco BHD León',
        tier: 'Enterprise V4',
        planType: 'Fijo Anual + Proyectos',
        deliverableCadence: 'Entregables Semanales (Viernes)',
        monthlyInvestmentDop: 210000,
        projectValueDop: 480000,
        contractedServices: ['Enlace Fibra 10Gbps Redundante', 'Monitoreo Sentinel SOC 24/7', 'Respaldo BGP'],
        activeTask: 'Despliegue Anillo Fibra Óptica & NOC Redundante',
        schedule: 'Lunes a Viernes 08:00 AM - 05:00 PM',
        deliveryDate: '2026-11-28',
        cpmId: 'PRJ-201'
      },
      {
        id: 'CLI-102',
        name: 'Asociación Popular (APAP)',
        tier: 'Enterprise V4',
        planType: 'Fijo Mensual',
        deliverableCadence: 'Entregable Mensual (Día 5)',
        monthlyInvestmentDop: 110000,
        projectValueDop: 0,
        contractedServices: ['Firewall Perimetral Gestionado', 'Análisis de Vulnerabilidades Mensual'],
        activeTask: 'Parcheo preventivo trimestral de nodos perimetrales',
        schedule: 'Primer Sábado de cada mes 02:00 AM - 06:00 AM',
        deliveryDate: '2026-12-05',
        cpmId: 'N/A'
      }
    ]
  },
  {
    id: 'CRT-02',
    name: 'Cartera Retail & Salud Corporativa',
    team: 'Operaciones de Red',
    manager: 'David Ulloa',
    description: 'Conectividad multisucursal SD-WAN, seguridad en puntos de venta POS y continuidad operativa.',
    monthlyValueDop: 245000,
    projectsValueDop: 95000,
    clients: [
      {
        id: 'CLI-201',
        name: 'Supermercados Bravo',
        tier: 'Corporativo V3',
        planType: 'Temporal / Auditoría',
        deliverableCadence: 'Entregables Semanales (Sábados)',
        monthlyInvestmentDop: 150000,
        projectValueDop: 95000,
        contractedServices: ['Auditoría FIM en Cajas POS', 'Enlaces SD-WAN 18 Sucursales'],
        activeTask: 'Auditoría Criptográfica FIM (Ley 53-07)',
        schedule: 'Lunes a Sábado 09:00 AM - 06:00 PM',
        deliveryDate: '2026-11-22',
        cpmId: 'ENC-108'
      }
    ]
  }
];

const INITIAL_CALENDAR_EVENTS = [
  { id: 'EVT-01', year: 2026, month: 11, day: 16, date: '2026-11-16', startTime: '09:00', endTime: '10:30', location: 'Sala SOC / Remoto', title: 'Reunión Directiva & Revisión SLA', category: 'REUNION', owner: 'Wellington Pérez', personal: true, completed: true, postponeCount: 0 },
  { id: 'EVT-02', year: 2026, month: 11, day: 16, date: '2026-11-16', startTime: '14:00', endTime: '16:00', location: 'Sede Banco BHD', title: 'Instalación Enlace Fibra Troncal', category: 'INSTALACION', owner: 'David Ulloa', personal: false, completed: false, postponeCount: 1 },
  { id: 'EVT-03', year: 2026, month: 11, day: 18, date: '2026-11-18', startTime: '10:00', endTime: '13:00', location: 'Cloud / Web', title: 'Ventana Lote V1: Subida Portales Web', category: 'LOTE_V1', owner: 'Joana Rosario', personal: false, completed: true, postponeCount: 0 },
  { id: 'EVT-04', year: 2026, month: 11, day: 20, date: '2026-11-20', startTime: '15:00', endTime: '16:30', location: 'Oficina Central', title: 'Auditoría Privada de Cumplimiento 80%', category: 'REUNION', owner: 'Wellington Pérez', personal: true, completed: false, postponeCount: 0 },
  { id: 'EVT-05', year: 2026, month: 11, day: 24, date: '2026-11-24', startTime: '08:00', endTime: '12:00', location: 'Data Center', title: 'Actualización Cuatrimestral Core & Firmware', category: 'ACTUALIZACION', owner: 'David Ulloa', personal: false, completed: false, postponeCount: 0 },
  { id: 'EVT-06', year: 2026, month: 11, day: 28, date: '2026-11-28', startTime: '11:00', endTime: '12:00', location: 'Remoto', title: 'Entrega Final Proyecto PRJ-201', category: 'ENTREGA', owner: 'Wellington Pérez', personal: true, completed: false, postponeCount: 0 },
  { id: 'EVT-07', year: 2027, month: 1, day: 15, date: '2027-01-15', startTime: '09:00', endTime: '11:00', location: 'NOC Central', title: 'Renovación Contrato Anual Banco BHD León', category: 'ACTUALIZACION', owner: 'Wellington Pérez', personal: true, completed: false, postponeCount: 0 }
];

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const CentroOperacionesYCarteras = ({ employees = [] }) => {
  const [subTab, setSubTab] = useState('calendario');
  const todayIso = new Date().toISOString().slice(0, 10);

  // Navegación Multi-Año y Multi-Mes
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(11); // 1-12
  const [selectedDay, setSelectedDay] = useState(16);

  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_calendar_events_v2');
      const base = saved ? JSON.parse(saved) : INITIAL_CALENDAR_EVENTS;

      // Sincronizar también renovaciones programadas desde ClientesEnterprise
      const scheduledOps = JSON.parse(localStorage.getItem('titanium_scheduled_ops_v1') || '[]');
      const existingIds = new Set(base.map((e) => e.id));
      const mappedOps = scheduledOps
        .filter((op) => !existingIds.has(op.id))
        .map((op) => {
          const [y, m, d] = String(op.date || '2026-11-30').split('-').map(Number);
          return {
            id: op.id,
            year: y || 2026,
            month: m || 11,
            day: d || 1,
            date: op.date || '2026-11-30',
            startTime: '09:00',
            endTime: '10:30',
            location: op.clientName || 'Cliente Enterprise',
            title: `[Renovación] ${op.title}`,
            category: 'ACTUALIZACION',
            owner: op.assignee || 'Wellington Pérez',
            personal: true,
            completed: false,
            postponeCount: 0
          };
        });

      return [...base, ...mappedOps];
    } catch {
      return INITIAL_CALENDAR_EVENTS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_calendar_events_v2', JSON.stringify(events));
    } catch {}
  }, [events]);

  // Filtro diario consolidado: 'ALL' | 'PENDING' | 'COMPLETED'
  const [dayTaskFilter, setDayTaskFilter] = useState('ALL');
  const [collisionAlert, setCollisionAlert] = useState(null);

  // Estados del Mini-Calendario Personal y Exportación Selectiva
  const [personalMiniDay, setPersonalMiniDay] = useState('ALL');
  const [exportScope, setExportScope] = useState('PERSONAL');
  const [selectedExportIds, setSelectedExportIds] = useState(['EVT-01', 'EVT-04', 'EVT-06']);

  // Formulario nuevo evento con validación de 30 minutos
  const [evTitle, setEvTitle] = useState('');
  const [evDateFull, setEvDateFull] = useState('2026-11-16');
  const [evStart, setEvStart] = useState('11:00');
  const [evEnd, setEvEnd] = useState('12:00');
  const [evLocation, setEvLocation] = useState('Oficina Central');
  const [evCategory, setEvCategory] = useState('REUNION');
  const [evOwner, setEvOwner] = useState(employees[0]?.name || 'Wellington Pérez');
  const [evPersonal, setEvPersonal] = useState(true);

  // Estados Carteras
  const [portfolios] = useState(INITIAL_PORTFOLIOS);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState(null);
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const activePortfolio = portfolios.find((p) => p.id === selectedPortfolioId) || null;

  // Tareas vencidas (fecha anterior a hoy y no completadas)
  const overdueTasks = useMemo(() => {
    return events.filter((ev) => !ev.completed && ev.date < todayIso);
  }, [events, todayIso]);

  const handleCreateEvent = (e) => {
    e.preventDefault();
    setCollisionAlert(null);
    if (!evTitle.trim() || !evDateFull) return;

    const newStart = toMinutes(evStart);
    const newEnd = toMinutes(evEnd);
    if (newEnd <= newStart) {
      setCollisionAlert('La hora de finalización debe ser posterior a la hora de inicio.');
      return;
    }

    const sameDayPersonEvents = events.filter((ev) => ev.date === evDateFull && ev.owner === evOwner);
    for (const existing of sameDayPersonEvents) {
      const exStart = toMinutes(existing.startTime);
      const exEnd = toMinutes(existing.endTime);
      const gapBefore = newStart - exEnd;
      const gapAfter = exStart - newEnd;
      const overlaps = newStart < exEnd && newEnd > exStart;
      const lessThan30Min =
        (!overlaps && gapBefore >= 0 && gapBefore < 30) ||
        (!overlaps && gapAfter >= 0 && gapAfter < 30);

      if (overlaps || lessThan30Min) {
        setCollisionAlert(
          `BLOQUEO MOTOR 30-MIN: ${evOwner} ya tiene "${existing.title}" (${existing.startTime}-${existing.endTime}). Se exige un mínimo de 30 minutos entre actividades.`
        );
        return;
      }
    }

    const [y, m, d] = evDateFull.split('-').map(Number);
    const created = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      year: y,
      month: m,
      day: d,
      date: evDateFull,
      startTime: evStart,
      endTime: evEnd,
      location: evLocation,
      title: evTitle.trim(),
      category: evCategory,
      owner: evOwner,
      personal: evPersonal,
      completed: false,
      postponeCount: 0
    };

    setEvents((prev) => [...prev, created]);
    setSelectedYear(y);
    setSelectedMonth(m);
    setSelectedDay(d);
    setEvTitle('');
  };

  const toggleEventCompleted = (id) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === id ? { ...ev, completed: !ev.completed } : ev))
    );
  };

  const postponeEventOneDay = (id) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== id) return ev;
        const dt = new Date(`${ev.date}T12:00:00`);
        dt.setDate(dt.getDate() + 1);
        const nextIso = dt.toISOString().slice(0, 10);
        const [y, m, d] = nextIso.split('-').map(Number);
        return {
          ...ev,
          year: y,
          month: m,
          day: d,
          date: nextIso,
          postponeCount: (ev.postponeCount || 0) + 1
        };
      })
    );
  };

  const selectedDateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;

  const allDayEvents = useMemo(() => {
    return events.filter((ev) => ev.date === selectedDateStr);
  }, [events, selectedDateStr]);

  const filteredDayEvents = useMemo(() => {
    return allDayEvents.filter((ev) => {
      if (dayTaskFilter === 'PENDING') return !ev.completed;
      if (dayTaskFilter === 'COMPLETED') return ev.completed;
      return true;
    });
  }, [allDayEvents, dayTaskFilter]);

  const filteredPortfolios = useMemo(() => {
    const q = portfolioSearch.toLowerCase().trim();
    return portfolios.filter((p) => {
      const matchTeam = teamFilter === 'ALL' || p.team === teamFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.manager.toLowerCase().includes(q) ||
        p.clients.some((c) => c.name.toLowerCase().includes(q));
      return matchTeam && matchQuery;
    });
  }, [portfolios, portfolioSearch, teamFilter]);

  // Eventos candidatos a exportación según alcance (Personal vs General) y Año/Mes
  const exportablePool = useMemo(() => {
    return events.filter((ev) => {
      const scopeMatch = exportScope === 'PERSONAL' ? ev.personal || ev.owner === 'Wellington Pérez' : true;
      return scopeMatch && ev.year === selectedYear && ev.month === selectedMonth;
    });
  }, [events, exportScope, selectedYear, selectedMonth]);

  const displayedPersonalEvents = useMemo(() => {
    if (personalMiniDay === 'ALL') return exportablePool;
    return exportablePool.filter((ev) => Number(ev.day) === Number(personalMiniDay));
  }, [exportablePool, personalMiniDay]);

  const toggleExportSelection = (id) => {
    setSelectedExportIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllExport = () => {
    const allIds = exportablePool.map((e) => e.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedExportIds.includes(id));
    setSelectedExportIds(allSelected ? [] : allIds);
  };

  const handleDownloadICS = () => {
    const chosen = events.filter((ev) => selectedExportIds.includes(ev.id));
    if (chosen.length === 0) {
      alert('Selecciona al menos un evento o haz clic en "Seleccionar Todos" para exportar.');
      return;
    }

    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Titanium Core ERP//Calendario Operativo//ES'
    ];

    chosen.forEach((ev) => {
      const cleanDate = ev.date.replace(/-/g, '');
      const cleanStart = ev.startTime.replace(':', '') + '00';
      const cleanEnd = ev.endTime.replace(':', '') + '00';
      icsLines.push(
        'BEGIN:VEVENT',
        `UID:${ev.id}@titanium.do`,
        `DTSTAMP:20261116T120000Z`,
        `DTSTART:${cleanDate}T${cleanStart}`,
        `DTEND:${cleanDate}T${cleanEnd}`,
        `SUMMARY:${ev.title} (${ev.owner})`,
        `LOCATION:${ev.location}`,
        'END:VEVENT'
      );
    });

    icsLines.push('END:VCALENDAR');
    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Titanium_Agenda_${selectedYear}_${selectedMonth}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenGoogleCalendar = () => {
    const chosen = events.filter((ev) => selectedExportIds.includes(ev.id));
    const first = chosen[0] || allDayEvents[0] || events[0];
    if (!first) return;
    const cleanDate = first.date.replace(/-/g, '');
    const startStr = `${cleanDate}T${first.startTime.replace(':', '')}00`;
    const endStr = `${cleanDate}T${first.endTime.replace(':', '')}00`;
    const gUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(first.title)}&dates=${startStr}/${endStr}&location=${encodeURIComponent(first.location)}&details=${encodeURIComponent('Sincronizado desde Titanium Core ERP')}`;
    window.open(gUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* SUB-BARRA DE NAVEGACIÓN */}
      <div className="px-6 py-3 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab('calendario')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'calendario' ? 'bg-purple-500 text-white shadow-md' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendario Multi-Año & Renovaciones</span>
          </button>
          <button
            onClick={() => setSubTab('personal')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'personal' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Sincronizar Google Calendar / Drive</span>
          </button>
          <button
            onClick={() => {
              setSubTab('carteras');
              setSelectedPortfolioId(null);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              subTab === 'carteras' ? 'bg-sky-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Carteras de Clientes & Planes</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {overdueTasks.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> {overdueTasks.length} Tarea(s) Vencida(s) / Pospuesta(s)
            </span>
          )}
          {subTab === 'carteras' && activePortfolio && (
            <button
              onClick={() => setSelectedPortfolioId(null)}
              className="text-sky-400 hover:underline font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver a Carteras
            </button>
          )}
        </div>
      </div>

      {/* SUB-VISTA 1: CALENDARIO MULTI-AÑO + VISTA DIARIA CONSOLIDADA */}
      {subTab === 'calendario' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-5">
          {/* ALERTA DE TAREAS VENCIDAS O POSPUESTAS */}
          {overdueTasks.length > 0 && (
            <div className="bg-rose-950/30 border border-rose-500/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  <strong>Atención Operativa:</strong> Tienes {overdueTasks.length} tarea(s) de fechas anteriores sin completar (ej. "{overdueTasks[0].title}" · Pospuesta {overdueTasks[0].postponeCount || 0} veces).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => postponeEventOneDay(overdueTasks[0].id)}
                  className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold"
                >
                  Posponer +1 Día
                </button>
                <button
                  type="button"
                  onClick={() => toggleEventCompleted(overdueTasks[0].id)}
                  className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-extrabold"
                >
                  Marcar Completada
                </button>
              </div>
            </div>
          )}

          {/* FORMULARIO AGENDAR EVENTO / CONTRATO MULTI-AÑO */}
          <form onSubmit={handleCreateEvent} className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-white">Agendar Evento, Contrato Anual o Renovación</span>
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input type="checkbox" checked={evPersonal} onChange={(e) => setEvPersonal(e.target.checked)} className="rounded accent-emerald-500" />
                <span>Incluir en sincronización Google Calendar / Drive</span>
              </label>
            </div>

            {collisionAlert && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500 text-rose-200 font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{collisionAlert}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <input
                type="text"
                placeholder="Título (ej. Contrato 2 Años Banco BHD, Mantenimiento...)..."
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                className="md:col-span-4 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
              <input
                type="date"
                value={evDateFull}
                onChange={(e) => setEvDateFull(e.target.value)}
                className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-white font-mono"
              />
              <input
                type="time"
                value={evStart}
                onChange={(e) => setEvStart(e.target.value)}
                className="md:col-span-1 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-white"
              />
              <input
                type="time"
                value={evEnd}
                onChange={(e) => setEvEnd(e.target.value)}
                className="md:col-span-1 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-white"
              />
              <div className="md:col-span-2">
                <TitaniumSelect
                  value={evOwner}
                  onChange={setEvOwner}
                  options={
                    employees.length > 0
                      ? employees.map((e) => ({ value: e.name, label: e.name }))
                      : [
                          { value: 'Wellington Pérez', label: 'Wellington Pérez' },
                          { value: 'David Ulloa', label: 'David Ulloa' }
                        ]
                  }
                />
              </div>
              <div className="md:col-span-1">
                <TitaniumSelect
                  value={evCategory}
                  onChange={setEvCategory}
                  options={[
                    { value: 'REUNION', label: 'Reunión' },
                    { value: 'INSTALACION', label: 'Instalación' },
                    { value: 'ACTUALIZACION', label: 'Renovación' },
                    { value: 'ENTREGA', label: 'Entrega' }
                  ]}
                />
              </div>
              <button type="submit" className="md:col-span-1 bg-purple-500 hover:bg-purple-400 text-white font-bold rounded-xl py-2 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* NAVEGADOR DE AÑOS Y MESES + MAPA OPERATIVO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              {/* SELECTOR DE AÑO Y MES */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-extrabold text-purple-300 font-mono"
                  >
                    {[2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                      <option key={yr} value={yr}>Año {yr}</option>
                    ))}
                  </select>

                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {MONTHS_ES.map((mName, idx) => (
                      <option key={mName} value={idx + 1}>{mName}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedYear(2026);
                      setSelectedMonth(11);
                      setSelectedDay(30);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-bold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Año Actual
                  </button>
                </div>

                <div className="flex gap-2 text-[10px]">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Todo Completado
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <span className="w-2 h-2 rounded-full bg-amber-400" /> Pendientes
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono text-slate-500">
                {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d) => <div key={d}>{d}</div>)}
              </div>

              {/* CUADRÍCULA LIMPIA SIN SOBRECARGA VISUAL */}
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 30 }, (_, idx) => {
                  const dayNum = idx + 1;
                  const evsForDay = events.filter(
                    (e) => e.year === selectedYear && e.month === selectedMonth && Number(e.day) === dayNum
                  );
                  const isSelected = Number(selectedDay) === dayNum;
                  const hasTasks = evsForDay.length > 0;
                  const allCompleted = hasTasks && evsForDay.every((e) => e.completed);

                  return (
                    <button
                      key={dayNum}
                      onClick={() => setSelectedDay(dayNum)}
                      className={`h-16 p-1.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        isSelected
                          ? 'bg-purple-500/20 border-purple-400 shadow-md'
                          : allCompleted
                          ? 'bg-emerald-950/35 border-emerald-500/40'
                          : hasTasks
                          ? 'bg-amber-950/25 border-amber-500/35'
                          : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <span className={`text-xs font-bold ${isSelected ? 'text-purple-300' : 'text-slate-300'}`}>
                        {dayNum}
                      </span>

                      {hasTasks && (
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded truncate ${
                            allCompleted
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {allCompleted
                            ? `✓ ${evsForDay.length} OK`
                            : `${evsForDay.filter((e) => !e.completed).length}/${evsForDay.length} pend.`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AGENDA CONSOLIDADA DEL DÍA CON BOTONES DE FILTRO */}
            <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 flex flex-col">
              <div className="border-b border-slate-800 pb-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {selectedDay} de {MONTHS_ES[selectedMonth - 1]} {selectedYear}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {allDayEvents.length === 0
                        ? 'Sin actividades agendadas'
                        : allDayEvents.every((e) => e.completed)
                        ? '✓ Todas las tareas del día están en verde (completadas)'
                        : `${allDayEvents.filter((e) => !e.completed).length} tarea(s) por completar`}
                    </p>
                  </div>
                </div>

                {/* BOTÓN GENERAL DE FILTRO DE TAREAS DEL DÍA */}
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  {[
                    { id: 'ALL', label: `Todas (${allDayEvents.length})` },
                    { id: 'PENDING', label: `Faltan (${allDayEvents.filter((e) => !e.completed).length})` },
                    { id: 'COMPLETED', label: `Completadas (${allDayEvents.filter((e) => e.completed).length})` }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDayTaskFilter(tab.id)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold transition ${
                        dayTaskFilter === tab.id
                          ? 'bg-purple-500 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 text-xs">
                {filteredDayEvents.length === 0 ? (
                  <p className="text-slate-500 text-center py-10">
                    No hay tareas en esta vista. Usa el formulario superior para agendar.
                  </p>
                ) : (
                  filteredDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`p-3.5 rounded-xl border space-y-2 transition ${
                        ev.completed
                          ? 'bg-emerald-950/20 border-emerald-500/40'
                          : 'bg-slate-950 border-amber-500/35'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-purple-400 font-bold">
                          {ev.startTime} - {ev.endTime}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(ev.postponeCount || 0) > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                              Pospuesta {ev.postponeCount}x
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300">
                            {ev.category}
                          </span>
                        </div>
                      </div>

                      <p className={`font-bold ${ev.completed ? 'text-emerald-300 line-through' : 'text-white'}`}>
                        {ev.title}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                        <span>
                          Resp: <strong className="text-sky-300">{ev.owner}</strong>
                        </span>

                        <div className="flex items-center gap-1.5">
                          {!ev.completed && (
                            <button
                              type="button"
                              onClick={() => postponeEventOneDay(ev.id)}
                              className="px-2 py-1 rounded bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 font-bold flex items-center gap-1"
                              title="Posponer tarea para mañana"
                            >
                              <Clock className="w-3 h-3" /> Posponer
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleEventCompleted(ev.id)}
                            className={`px-2.5 py-1 rounded font-bold flex items-center gap-1 ${
                              ev.completed
                                ? 'bg-slate-800 text-slate-300'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {ev.completed ? 'Reabrir' : 'Completar'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VISTA 2: SINCRONIZAR GOOGLE CALENDAR & DRIVE */}
      {subTab === 'personal' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-5 text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">Sincronización con Google Calendar & Bóveda Drive</h3>
                <p className="text-[11px] text-slate-400">
                  Exporta tu agenda en formato universal .ICS para Drive/Outlook o abre directo en Google Calendar
                </p>
              </div>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => {
                    setExportScope('PERSONAL');
                    setPersonalMiniDay('ALL');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    exportScope === 'PERSONAL' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Mi Agenda Personal
                </button>
                <button
                  onClick={() => {
                    setExportScope('GENERAL');
                    setPersonalMiniDay('ALL');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    exportScope === 'GENERAL' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Agenda General Empresa
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllExport}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5"
              >
                <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                <span>Seleccionar Todos ({exportablePool.length})</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadICS}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar .ICS para Drive ({selectedExportIds.length})</span>
              </button>
              <button
                type="button"
                onClick={handleOpenGoogleCalendar}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en Google Calendar</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-slate-100 text-slate-900 rounded-2xl p-4 shadow-xl space-y-3 h-fit border border-slate-300">
              <div className="flex items-center justify-between border-b border-slate-300 pb-2">
                <span className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
                  {MONTHS_ES[selectedMonth - 1]} {selectedYear}
                </span>
                <button
                  onClick={() => setPersonalMiniDay('ALL')}
                  className="text-[11px] font-bold text-sky-700 hover:underline"
                >
                  Ver Todo el Mes
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500">
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 30 }, (_, i) => {
                  const d = i + 1;
                  const hasEv = exportablePool.some((e) => Number(e.day) === d);
                  const isSel = Number(personalMiniDay) === d;
                  return (
                    <button
                      key={d}
                      onClick={() => setPersonalMiniDay(d)}
                      className={`h-8 rounded-lg text-xs font-bold flex flex-col items-center justify-center transition ${
                        isSel
                          ? 'bg-slate-900 text-white shadow'
                          : hasEv
                          ? 'bg-emerald-200 text-emerald-950 hover:bg-emerald-300'
                          : 'hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <span>{d}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-2.5">
              {displayedPersonalEvents.map((ev) => {
                const isChecked = selectedExportIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    onClick={() => toggleExportSelection(ev.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition flex items-center justify-between gap-4 ${
                      isChecked
                        ? 'bg-emerald-950/25 border-emerald-500/50'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      {isChecked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-600 shrink-0" />
                      )}
                      <div>
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span className="text-emerald-400 font-bold">
                            {ev.date} · {ev.startTime} - {ev.endTime}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-300">{ev.owner}</span>
                        </div>
                        <h4 className="text-sm font-bold text-white mt-0.5">{ev.title}</h4>
                        <p className="text-slate-400 text-[11px]">Sede: {ev.location}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        isChecked ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isChecked ? 'Incluido' : 'Omitir'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-VISTA 3: CARTERAS DE CLIENTES */}
      {subTab === 'carteras' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {!activePortfolio && (
            <>
              <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={portfolioSearch}
                    onChange={(e) => setPortfolioSearch(e.target.value)}
                    placeholder="Buscar cartera, cliente, plan o gestor..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-3 py-2 text-xs text-white"
                  />
                </div>
                <TitaniumSelect
                  value={teamFilter}
                  onChange={setTeamFilter}
                  className="w-56"
                  options={[
                    { value: 'ALL', label: 'Todos los Equipos' },
                    { value: 'Ciberseguridad & Redes', label: 'Ciberseguridad & Redes' },
                    { value: 'Operaciones de Red', label: 'Operaciones de Red' }
                  ]}
                />
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="p-3.5">Cartera / Portafolio</th>
                      <th className="p-3.5">Equipo & Gestor</th>
                      <th className="p-3.5">Clientes</th>
                      <th className="p-3.5">Inversión Mensual</th>
                      <th className="p-3.5">Valor Proyectos</th>
                      <th className="p-3.5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredPortfolios.map((port) => (
                      <tr
                        key={port.id}
                        onClick={() => setSelectedPortfolioId(port.id)}
                        className="hover:bg-slate-800/50 cursor-pointer transition"
                      >
                        <td className="p-3.5">
                          <span className="font-bold text-white block">{port.name}</span>
                          <span className="text-[11px] text-slate-400 line-clamp-1">{port.description}</span>
                        </td>
                        <td className="p-3.5">
                          <span className="text-sky-300 font-semibold block">{port.manager}</span>
                          <span className="text-[10px] text-slate-400">{port.team}</span>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-white">{port.clients.length} activos</td>
                        <td className="p-3.5 font-mono font-bold text-emerald-400">
                          RD$ {port.monthlyValueDop.toLocaleString()}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-sky-400">
                          RD$ {port.projectsValueDop.toLocaleString()}
                        </td>
                        <td className="p-3.5 text-right">
                          <span className="inline-flex items-center gap-1 text-sky-400 font-bold">
                            Abrir <ChevronRight className="w-4 h-4" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activePortfolio && (
            <div className="space-y-4 text-xs">
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-white">{activePortfolio.name}</h3>
                  <p className="text-slate-400">{activePortfolio.description}</p>
                </div>
                <span className="font-mono font-extrabold text-emerald-400 text-base">
                  Total: RD$ {(activePortfolio.monthlyValueDop + activePortfolio.projectsValueDop).toLocaleString()}
                </span>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="p-3.5">Cliente & Plan</th>
                      <th className="p-3.5">Cadencia Entregables</th>
                      <th className="p-3.5">Servicios Vigentes</th>
                      <th className="p-3.5">Horario & Entrega</th>
                      <th className="p-3.5">Ruta Crítica</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activePortfolio.clients.map((cli) => (
                      <tr key={cli.id} className="hover:bg-slate-800/40">
                        <td className="p-3.5">
                          <strong className="text-white block">{cli.name}</strong>
                          <span className="text-[10px] text-purple-300">{cli.planType}</span>
                        </td>
                        <td className="p-3.5 text-emerald-300 font-semibold">{cli.deliverableCadence}</td>
                        <td className="p-3.5 text-slate-300">{cli.contractedServices.join(' · ')}</td>
                        <td className="p-3.5 font-mono text-[11px] text-slate-300">
                          {cli.schedule}
                          <span className="block text-amber-300 font-bold">Entrega: {cli.deliveryDate}</span>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-sky-400">{cli.cpmId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};