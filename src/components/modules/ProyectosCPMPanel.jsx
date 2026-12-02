// src/components/modules/ProyectosCPMPanel.jsx
import React, { useState, useMemo } from 'react';
import {
  GitBranch, AlertTriangle, CheckCircle2, Clock, Award, Users,
  FileText, Upload, ShieldCheck, DollarSign, ChevronRight, Plus,
  Search, X
} from 'lucide-react';
import { CreadorProyectoCPMModal } from './CreadorProyectoCPMModal';
import { TitaniumSelect } from '../ui/TitaniumSelect';

const INITIAL_PROJECTS = [
  {
    id: 'PRJ-201',
    type: 'PROYECTO',
    title: 'Despliegue Anillo Fibra Óptica & NOC Redundante',
    client: 'Banco BHD León',
    priority: 'CRÍTICO',
    leaderId: 'EMP-001',
    leaderName: 'Wellington Pérez',
    team: [
      { id: 'EMP-001', name: 'Wellington Pérez', role: 'Arquitecto & Auditor Ruta Crítica' },
      { id: 'EMP-002', name: 'David Ulloa', role: 'Ingeniero Despliegue Troncal' }
    ],
    budgetDop: 480000,
    bonusRule: {
      enabled: true,
      type: 'PORCENTAJE_UTILIDAD',
      value: '8% del margen neto',
      payoutMoment: 'FIN_PROYECTO',
      penaltyRule: 'Si se excede el Tiempo Tardío sin justificación: -15% del bono por cada 24h de retraso.'
    },
    requirements: [
      { id: 'REQ-1', text: 'Certificación OTDR de atenuación < 0.25 dB/km en 12 hilos', done: true },
      { id: 'REQ-2', text: 'Pruebas de conmutación BGP automática en menos de 3 segundos', done: true },
      { id: 'REQ-3', text: 'Acta de entrega firmada por el cliente y diagrama de topología', done: false }
    ],
    deliverables: [
      { id: 'DEL-1', name: 'Topologia_BGP_Redundante_v2.pdf', size: '2.4 MB', uploadedBy: 'Wellington Pérez', status: 'APROBADO' }
    ],
    cpmNodes: [
      { id: 'N1', task: 'Levantamiento y Permisos Municipales', owner: 'Joana Rosario', optimalHrs: 24, maxHrs: 36, lateHrs: 48, actualHrs: 22, status: 'COMPLETADO' },
      { id: 'N2', task: 'Tendido de Fibra Troncal y Empalmes', owner: 'David Ulloa', optimalHrs: 48, maxHrs: 72, lateHrs: 96, actualHrs: 81, status: 'ESTANCADO' },
      { id: 'N3', task: 'Configuración Routers Core & Auditoría SOC', owner: 'Wellington Pérez', optimalHrs: 16, maxHrs: 24, lateHrs: 32, actualHrs: 0, status: 'PENDIENTE' }
    ],
    auditScore: 92,
    adminScore: 95
  },
  {
    id: 'ENC-108',
    type: 'ENCARGO_INDIVIDUAL',
    title: 'Auditoría Criptográfica FIM (Ley 53-07)',
    client: 'Supermercados Bravo',
    priority: 'ALTA',
    leaderId: 'EMP-001',
    leaderName: 'Wellington Pérez',
    team: [
      { id: 'EMP-001', name: 'Wellington Pérez', role: 'Responsable Único (Encargo Individual)' }
    ],
    budgetDop: 95000,
    bonusRule: {
      enabled: true,
      type: 'MONTO_FIJO',
      value: 'Bono Fijo RD$ 12,000',
      payoutMoment: 'FIN_ETAPA',
      penaltyRule: 'Incumplimiento: -25 pts y registro rojo en expediente.'
    },
    requirements: [
      { id: 'REQ-10', text: 'Reporte de vulnerabilidades OWASP / ISO-27001', done: true },
      { id: 'REQ-11', text: 'Implementación de alertas automáticas de modificación de archivos', done: true }
    ],
    deliverables: [
      { id: 'DEL-9', name: 'Matriz_Hashes_POS_Bravo.zip', size: '42.1 MB', uploadedBy: 'Wellington Pérez', status: 'APROBADO' }
    ],
    cpmNodes: [
      { id: 'E1', task: 'Escaneo de Integridad en 18 Sucursales POS', owner: 'Wellington Pérez', optimalHrs: 12, maxHrs: 18, lateHrs: 24, actualHrs: 11, status: 'COMPLETADO' }
    ],
    auditScore: 98,
    adminScore: 96
  }
];

export const ProyectosCPMPanel = ({ employees = [] }) => {
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState(INITIAL_PROJECTS[0].id);
  const [filterType, setFilterType] = useState('ALL');
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [cpmStatusFilter, setCpmStatusFilter] = useState('ALL');
  const [ownerFilter, setOwnerFilter] = useState('ALL');

  const [auditRating, setAuditRating] = useState(92);
  const [adminRating, setAdminRating] = useState(95);

  const ownerOptions = useMemo(() => {
    const names = new Set();
    projects.forEach(p => {
      names.add(p.leaderName);
      p.team.forEach(m => names.add(m.name));
    });
    return [{ value: 'ALL', label: 'Responsable: Todos' }, ...Array.from(names).map(n => ({ value: n, label: n }))];
  }, [projects]);

  const visibleProjects = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return projects.filter(p => {
      const matchType = filterType === 'ALL' || p.type === filterType;
      const matchPriority = priorityFilter === 'ALL' || p.priority === priorityFilter;
      const hasStalled = p.cpmNodes.some(n => n.status === 'ESTANCADO' || n.actualHrs > n.maxHrs);
      const allCompleted = p.cpmNodes.every(n => n.status === 'COMPLETADO');
      const matchCpm =
        cpmStatusFilter === 'ALL' ||
        (cpmStatusFilter === 'ESTANCADO' && hasStalled) ||
        (cpmStatusFilter === 'EN_TIEMPO' && !hasStalled && !allCompleted) ||
        (cpmStatusFilter === 'COMPLETADO' && allCompleted);
      const matchOwner =
        ownerFilter === 'ALL' ||
        p.leaderName === ownerFilter ||
        p.team.some(m => m.name === ownerFilter);
      const matchSearch =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.leaderName.toLowerCase().includes(q);

      return matchType && matchPriority && matchCpm && matchOwner && matchSearch;
    });
  }, [projects, filterType, priorityFilter, cpmStatusFilter, ownerFilter, searchTerm]);

  const activeProject = visibleProjects.find(p => p.id === selectedProjectId) || visibleProjects[0] || null;

  const handleUploadDeliverable = () => {
    if (!activeProject) return;
    const fileName = `Entregable_Validado_${Date.now().toString().slice(-4)}.pdf`;
    setProjects(prev => prev.map(p => {
      if (p.id !== activeProject.id) return p;
      return {
        ...p,
        deliverables: [
          ...p.deliverables,
          { id: `DEL-${Date.now()}`, name: fileName, size: '1.8 MB', uploadedBy: 'Wellington Pérez', status: 'EN_REVISION' }
        ]
      };
    }));
  };

  const toggleRequirement = (reqId) => {
    if (!activeProject) return;
    setProjects(prev => prev.map(p => {
      if (p.id !== activeProject.id) return p;
      return {
        ...p,
        requirements: p.requirements.map(r => r.id === reqId ? { ...r, done: !r.done } : r)
      };
    }));
  };

  const finalCombinedScore = Math.round((Number(auditRating) + Number(adminRating)) / 2);

  return (
    <div className="flex-1 p-6 overflow-hidden flex flex-col gap-4">
      
      {/* BARRA SUPERIOR DE FILTROS CON DROPDOWNS PERSONALIZADOS */}
      <div className="bg-slate-900/90 border border-slate-800 p-3.5 rounded-2xl space-y-2.5 shadow-lg shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar proyecto, cliente, responsable, ID o tarea CPM..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-8 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-2.5 text-slate-500 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <TitaniumSelect
            value={priorityFilter}
            onChange={setPriorityFilter}
            className="w-44"
            options={[
              { value: 'ALL', label: 'Prioridad: Todas' },
              { value: 'CRÍTICO', label: 'Crítico' },
              { value: 'ALTA', label: 'Alta' },
              { value: 'NORMAL', label: 'Normal' }
            ]}
          />

          <TitaniumSelect
            value={cpmStatusFilter}
            onChange={setCpmStatusFilter}
            className="w-48"
            options={[
              { value: 'ALL', label: 'Estado CPM: Todos' },
              { value: 'ESTANCADO', label: '⚠ Estancados' },
              { value: 'EN_TIEMPO', label: '⏱ En Curso' },
              { value: 'COMPLETADO', label: '✓ Completados' }
            ]}
          />

          <TitaniumSelect
            value={ownerFilter}
            onChange={setOwnerFilter}
            className="w-52"
            options={ownerOptions}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'Todos los Entregables' },
              { id: 'PROYECTO', label: 'Proyectos de Equipo' },
              { id: 'ENCARGO_INDIVIDUAL', label: 'Encargos Individuales' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  filterType === tab.id
                    ? 'bg-sky-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setIsCreatorOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-400 hover:to-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow-md transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Proyecto / Código CPM</span>
            </button>

            <span className="text-slate-400">
              Mostrando <strong className="text-sky-400">{visibleProjects.length}</strong> de {projects.length}
            </span>
          </div>
        </div>
      </div>

      {/* GRID CON SCROLLS INDEPENDIENTES Y ALTURA CONTROLADA (NO SE DESBORDA) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* COLUMNA IZQUIERDA: SCROLL PROPIO */}
        <div className="lg:col-span-4 overflow-y-auto pr-1.5 space-y-3 min-h-0">
          {visibleProjects.map(proj => {
            const hasStalledNode = proj.cpmNodes.some(n => n.status === 'ESTANCADO' || n.actualHrs > n.maxHrs);
            const isSelected = activeProject && proj.id === activeProject.id;
            return (
              <div
                key={proj.id}
                onClick={() => setSelectedProjectId(proj.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition space-y-2.5 ${
                  isSelected
                    ? 'bg-slate-900 border-sky-500 shadow-lg shadow-sky-950/30'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    proj.type === 'PROYECTO' ? 'bg-purple-500/20 text-purple-300' : 'bg-sky-500/20 text-sky-300'
                  }`}>
                    {proj.type === 'PROYECTO' ? 'Proyecto Equipo' : 'Encargo Individual'}
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    proj.priority === 'CRÍTICO' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {proj.priority}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white leading-snug">{proj.title}</h3>
                  <p className="text-xs text-slate-400">{proj.client} · Líder: {proj.leaderName}</p>
                </div>

                {hasStalledNode ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-400 bg-rose-950/40 border border-rose-500/30 px-2.5 py-1.5 rounded-xl">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Tarea estancada en Ruta Crítica</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 px-2.5 py-1.5 rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Flujo dentro de tiempo óptimo</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span className="font-mono text-emerald-400 font-bold">RD$ {proj.budgetDop.toLocaleString()}</span>
                  <span className="flex items-center gap-1 text-sky-400 font-semibold">Ver CPM <ChevronRight className="w-3.5 h-3.5" /></span>
                </div>
              </div>
            );
          })}
        </div>

        {/* COLUMNA DERECHA: SCROLL PROPIO */}
        {activeProject && (
          <div className="lg:col-span-8 overflow-y-auto pr-1.5 space-y-5 min-h-0">
            
            {/* Encabezado & Reglas */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-sky-400 font-bold">{activeProject.id}</span>
                    {activeProject.bonusRule.penaltyRule && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold">
                        ENTREGABLE CRÍTICO (CON SANCIÓN)
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold text-white mt-1">{activeProject.title}</h2>
                  <p className="text-xs text-slate-400">{activeProject.client}</p>
                </div>

                <div className="bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl text-right">
                  <span className="text-[10px] text-slate-400 uppercase block">Valor del Proyecto</span>
                  <span className="text-lg font-extrabold text-emerald-400 font-mono">
                    RD$ {activeProject.budgetDop.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-300 flex items-center gap-1.5 uppercase text-[10px] font-mono">
                    <Users className="w-3.5 h-3.5 text-sky-400" /> Equipo & Roles Asignados
                  </h4>
                  <div className="space-y-1.5">
                    {activeProject.team.map(member => (
                      <div key={member.id} className="flex items-center justify-between bg-slate-900 px-2.5 py-1.5 rounded-lg">
                        <span className="font-semibold text-white">{member.name}</span>
                        <span className="text-[11px] text-sky-300">{member.role}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-300 flex items-center gap-1.5 uppercase text-[10px] font-mono">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> Compensación & Penalización
                  </h4>
                  <p className="text-slate-200">
                    <strong className="text-emerald-400">Bono:</strong> {activeProject.bonusRule.value}
                  </p>
                  <p className="text-slate-300">
                    <strong className="text-amber-400">Entrega de Bono:</strong> {activeProject.bonusRule.payoutMoment}
                  </p>
                  <p className="text-[11px] text-rose-300 bg-rose-950/40 p-2 rounded-lg border border-rose-500/20">
                    {activeProject.bonusRule.penaltyRule}
                  </p>
                </div>
              </div>

              {/* Checklist y Entregables */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-300 uppercase text-[10px] font-mono">Checklist de Requerimientos</h4>
                  {activeProject.requirements.map(req => (
                    <label key={req.id} className="flex items-start gap-2 cursor-pointer text-slate-300 hover:text-white">
                      <input
                        type="checkbox"
                        checked={req.done}
                        onChange={() => toggleRequirement(req.id)}
                        className="mt-0.5 rounded border-slate-700 bg-slate-900 text-emerald-500"
                      />
                      <span className={req.done ? 'line-through text-slate-500' : ''}>{req.text}</span>
                    </label>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-300 uppercase text-[10px] font-mono">Expedientes & Entregables</h4>
                    <button
                      onClick={handleUploadDeliverable}
                      className="text-[11px] bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold"
                    >
                      <Upload className="w-3 h-3" /> Subir Archivo
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeProject.deliverables.map(del => (
                      <div key={del.id} className="flex items-center justify-between bg-slate-900 px-2.5 py-1.5 rounded-lg">
                        <span className="flex items-center gap-1.5 text-slate-200 truncate">
                          <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span className="truncate">{del.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{del.size}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Motor CPM */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-sky-400" />
                    <span>Panel de Ruta Crítica (CPM) — Detección de Estancamiento</span>
                  </h3>
                  <p className="text-xs text-slate-400">Compara Tiempo Óptimo, Tiempo Máximo y Tiempo Tardío límite por nodo</p>
                </div>
              </div>

              <div className="space-y-3">
                {activeProject.cpmNodes.map(node => {
                  const isStalled = node.actualHrs > node.maxHrs || node.status === 'ESTANCADO';
                  return (
                    <div
                      key={node.id}
                      className={`p-4 rounded-xl border ${
                        isStalled ? 'bg-rose-950/25 border-rose-500/50' : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-400">{node.id}</span>
                          <span className="text-xs font-bold text-white">{node.task}</span>
                          {isStalled && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse">
                              ESTANCADO ({node.actualHrs}h)
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">Responsable: <strong className="text-slate-200">{node.owner}</strong></span>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center text-[11px] bg-slate-900/90 p-2.5 rounded-lg border border-slate-800/80">
                        <div>
                          <span className="text-slate-500 block">Tiempo Óptimo</span>
                          <strong className="text-emerald-400 font-mono">{node.optimalHrs} hrs</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Tiempo Máximo</span>
                          <strong className="text-amber-400 font-mono">{node.maxHrs} hrs</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Tiempo Tardío (Límite)</span>
                          <strong className="text-rose-400 font-mono">{node.lateHrs} hrs</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Tiempo Real</span>
                          <strong className={`font-mono ${isStalled ? 'text-rose-400' : 'text-sky-400'}`}>{node.actualHrs} hrs</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cierre Calificación Dual */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Cierre de Entrega & Calificación Dual (Auditoría + Admin)</span>
                </h4>
                <p className="text-xs text-slate-400">Promedio pondera la eficiencia técnica y la puntualidad para el bono final</p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Nota Auditoría (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={auditRating}
                    onChange={(e) => setAuditRating(e.target.value)}
                    className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Nota Admin (0-100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={adminRating}
                    onChange={(e) => setAdminRating(e.target.value)}
                    className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
                <div className="bg-emerald-500/15 border border-emerald-500/40 px-4 py-2 rounded-xl text-center">
                  <span className="text-[10px] text-emerald-300 uppercase block">Nota Final</span>
                  <span className="text-lg font-extrabold text-emerald-400 font-mono">{finalCombinedScore} pts</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      <CreadorProyectoCPMModal
        isOpen={isCreatorOpen}
        onClose={() => setIsCreatorOpen(false)}
        onSaveProject={(newProj) => {
          setProjects(prev => [newProj, ...prev]);
          setSelectedProjectId(newProj.id);
        }}
        employees={employees}
      />
    </div>
  );
};