// src/components/modules/CreadorProyectoCPMModal.jsx
import React, { useState } from 'react';
import {
  X, GitBranch, Sparkles, Copy, Check, Play, Upload,
  Users, User, Calendar, ShieldAlert, ArrowRight
} from 'lucide-react';
import { sanitizeAndValidate } from '../../core/security/titaniumProtocols';

const DEFAULT_CPM_CODE = `[
  { "id": "N1", "task": "Levantamiento Técnico & Alcance", "owner": "Wellington Pérez", "optimalHrs": 8, "maxHrs": 12, "lateHrs": 16, "status": "PENDIENTE" },
  { "id": "N2", "task": "Despliegue de Infraestructura", "owner": "David Ulloa", "optimalHrs": 24, "maxHrs": 36, "lateHrs": 48, "status": "PENDIENTE" },
  { "id": "N3", "task": "Auditoría de Campo & Acta", "owner": "Joana Rosario", "optimalHrs": 6, "maxHrs": 10, "lateHrs": 14, "status": "PENDIENTE" }
]`;

const AI_PROMPT_TEMPLATE = `Actúa como Ingeniero de Proyectos CPM. Genera ÚNICAMENTE un arreglo JSON válido (sin texto adicional) para un diagrama de Ruta Crítica con esta estructura exacta:
[
  { "id": "N1", "task": "Nombre de la etapa", "owner": "Responsable", "optimalHrs": 8, "maxHrs": 12, "lateHrs": 16, "status": "PENDIENTE" }
]
Descripción del proyecto: [PEGA AQUÍ LA DESCRIPCIÓN DE TU PROYECTO]`;

export const CreadorProyectoCPMModal = ({ isOpen, onClose, onSaveProject, employees = [] }) => {
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('Banco BHD León');
  const [type, setType] = useState('PROYECTO'); // 'PROYECTO' (Colaborativo) | 'ENCARGO_INDIVIDUAL'
  const [priority, setPriority] = useState('ALTA');
  const [valueDop, setValueDop] = useState(180000);
  const [scheduleRule, setScheduleRule] = useState('Lunes a Viernes • 08:00 AM - 05:00 PM');
  const [leaderName, setLeaderName] = useState(employees[0]?.name || 'Wellington Pérez');
  const [selectedTeam, setSelectedTeam] = useState(['David Ulloa']);
  const [description, setDescription] = useState('');
  const [docName, setDocName] = useState('');

  // Motor de Código Inyectado para Diagrama CPM
  const [cpmCode, setCpmCode] = useState(DEFAULT_CPM_CODE);
  const [parsedNodes, setParsedNodes] = useState(() => JSON.parse(DEFAULT_CPM_CODE));
  const [codeError, setCodeError] = useState(null);
  const [promptCopied, setPromptCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
    setPromptCopied(true);
    setTimeout(() => setPromptCopied(false), 2500);
  };

  const handleRenderCpmCode = () => {
    try {
      const parsed = JSON.parse(cpmCode);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('El código debe ser una lista JSON de nodos [ { id, task, owner, optimalHrs, maxHrs, lateHrs } ].');
      }
      setParsedNodes(parsed);
      setCodeError(null);
    } catch (err) {
      setCodeError(err.message);
    }
  };

  const toggleMember = (name) => {
    setSelectedTeam(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const check = sanitizeAndValidate(title);
    if (!check.safe || !check.clean) {
      alert('Verifica el título del proyecto (sin caracteres maliciosos).');
      return;
    }

    const newProject = {
      id: `${type === 'PROYECTO' ? 'PRJ' : 'ENC'}-${Math.floor(300 + Math.random() * 600)}`,
      type,
      title: check.clean,
      client,
      valueDop: Number(valueDop) || 0,
      priority,
      isCritical: priority === 'CRÍTICA',
      status: 'OPTIMO',
      scheduleRule,
      leader: { id: 'EMP-001', name: leaderName, role: type === 'PROYECTO' ? 'Líder de Proyecto' : 'Responsable Único' },
      team: type === 'PROYECTO'
        ? selectedTeam.map((name, i) => ({ id: `TM-${i}`, name, role: 'Especialista Asignado' }))
        : [],
      description: description || 'Proyecto operativo con control de Ruta Crítica CPM.',
      requirements: ['Cumplimiento de nodos CPM dentro de Tiempo Máximo', 'Acta de conformidad del cliente'],
      compensationFormat: {
        type: 'PORCENTUAL',
        rate: `8% del valor neto (RD$ ${Math.round(Number(valueDop) * 0.08).toLocaleString()})`,
        payoutTrigger: 'FIN_ETAPA',
        penaltyRule: 'Retraso > Tiempo Tardío: -30 pts y retención de bono'
      },
      cpmNodes: parsedNodes,
      fieldAudit: {
        pilotClient: client,
        freeTrialDays: 7,
        clientImpact: 'En fase de despliegue inicial',
        clientOpinion: 'Pendiente de evaluación post-entrega.',
        endUserFeedback: 'En monitoreo.',
        auditorScore: 90,
        adminScore: null,
        adminDeadlineExpired: false
      },
      attachments: docName ? [{ name: docName, size: '4.2 MB', uploader: leaderName }] : []
    };

    onSaveProject(newProject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-sky-400" />
              <span>Crear Proyecto / Encargo & Motor de Ruta Crítica (CPM)</span>
            </h2>
            <p className="text-xs text-slate-400">Configura equipo, horarios obligatorios e inyecta el código de diagrama CPM</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          {/* Tipo Colaborativo vs Individual y Prioridad */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="text-slate-400 block mb-1">Nombre del Proyecto o Encargo *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Migración Core SD-WAN Sucursales"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Modalidad</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                <option value="PROYECTO">Colaborativo (Equipo)</option>
                <option value="ENCARGO_INDIVIDUAL">Individual (1 Persona)</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                <option value="CRÍTICA">CRÍTICA (Con Sanción)</option>
                <option value="ALTA">ALTA</option>
                <option value="NORMAL">NORMAL</option>
              </select>
            </div>
          </div>

          {/* Cliente, Valor RD$ y Horario Obligatorio */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Cliente / Cartera Vinculada</label>
              <input
                type="text"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Valor Económico (RD$)</label>
              <input
                type="number"
                value={valueDop}
                onChange={(e) => setValueDop(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-400 font-mono font-bold"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Horario Obligatorio / Frecuencia</label>
              <input
                type="text"
                value={scheduleRule}
                onChange={(e) => setScheduleRule(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          {/* Líder, Integrantes y Documento Opcional */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Líder / Responsable Principal</label>
              <select
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              >
                {employees.map(e => <option key={e.id} value={e.name}>{e.name}</option>)}
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Integrantes Colaborativos</label>
              <div className="flex flex-wrap gap-1.5 bg-slate-950 p-2 rounded-xl border border-slate-800">
                {employees.map(e => (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => toggleMember(e.name)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      selectedTeam.includes(e.name) ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {e.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Documento Técnico (Opcional)</label>
              <label className="w-full flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-bold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span className="truncate">{docName || 'Adjuntar Especificación'}</span>
                <input type="file" className="hidden" onChange={(e) => setDocName(e.target.files?.[0]?.name || '')} />
              </label>
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Descripción y Alcance Operativo</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe los objetivos, entregables y criterios de aceptación..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          {/* MOTOR DE DIAGRAMA DE RUTA CRÍTICA POR CÓDIGO INYECTADO + PROMPT IA */}
          <div className="bg-slate-950 border border-sky-500/30 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Inyector de Código de Ruta Crítica (CPM) & Prompt IA</span>
                </h4>
                <p className="text-[11px] text-slate-400">Copia el prompt para generar la ruta con IA o edita el JSON y presiona "Renderizar Diagrama".</p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 font-bold flex items-center gap-1"
                >
                  {promptCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{promptCopied ? 'Prompt Copiado' : 'Copiar Prompt IA'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRenderCpmCode}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Renderizar Diagrama</span>
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={cpmCode}
              onChange={(e) => setCpmCode(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-emerald-300 focus:outline-none focus:border-sky-500"
            />

            {codeError && <p className="text-rose-400 text-[11px]">Error de sintaxis en código CPM: {codeError}</p>}

            {/* Vista Previa Visual del Diagrama CPM Conectado */}
            <div className="pt-2">
              <span className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Vista Previa del Diagrama CPM en Vivo:</span>
              <div className="flex flex-wrap items-center gap-2">
                {parsedNodes.map((node, i) => (
                  <React.Fragment key={node.id || i}>
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-sky-500/40 min-w-[180px] space-y-1">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-sky-400 font-bold">{node.id}</span>
                        <span className="text-amber-300">{node.optimalHrs}h / {node.maxHrs}h / {node.lateHrs}h</span>
                      </div>
                      <p className="font-bold text-white text-[11px] truncate">{node.task}</p>
                      <p className="text-[10px] text-slate-400">{node.owner}</p>
                    </div>
                    {i < parsedNodes.length - 1 && <ArrowRight className="w-4 h-4 text-sky-400 shrink-0" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold">
              Cancelar
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-extrabold">
              Guardar Proyecto y Activar Ruta Crítica
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};