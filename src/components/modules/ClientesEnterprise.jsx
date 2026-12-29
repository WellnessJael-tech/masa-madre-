// src/components/modules/ClientesEnterprise.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Users, Plus, Search, FileSignature, Ticket,
  CheckCircle2, AlertTriangle, Network, ArrowRight,
  X, Trash2, Lock, Zap, Edit3, CalendarClock,
  Database, Receipt, Paperclip, Send, Eye, RefreshCw,
  ShieldAlert, RotateCcw
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { SemaforoClientes } from './AdminOperaciones';
import { CotizacionesCRM } from './CotizacionesCRM';
import { CloudServiciosAdmin } from './CloudServiciosAdmin';

const DB_CATALOG_OPTIONS = [
  { value: 'PostgreSQL 16 (Clúster Estándar)', label: 'PostgreSQL 16 (Estándar EWB Sin recargo)' },
  { value: 'MongoDB 7.0 (Clúster Estándar)', label: 'MongoDB 7.0 (Estándar EWB Sin recargo)' },
  { value: 'MySQL 8.0 (Clúster Estándar)', label: 'MySQL 8.0 (Estándar EWB Sin recargo)' },
  { value: 'Oracle / SQL Server (+25% Aprovisionamiento Temporal)', label: 'Oracle / SQL Server (Motor Especializado +25%)' }
];

const addDaysToDate = (isoDate, days) => {
  const base = isoDate ? new Date(`${isoDate}T12:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
  base.setDate(base.getDate() + Number(days || 30));
  return base.toISOString().slice(0, 10);
};

export const ClientesEnterprise = ({ onOpenTopology }) => {
  const {
    clients = [],
    addClient,
    updateClientStageOrLegal,
    deleteClient,
    tickets = [],
    addTicket,
    resolveTicket,
    employees = [],
    invoices = [],
    dbInstances = [],
    syncFromBackend
  } = useEwbStore();

  const [activeTab, setActiveTab] = useState('directory');
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [toastMsg, setToastMsg] = useState(null);

  const notify = (text, type = 'ok') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4500);
  };

  // Respaldo de clientes eliminados para recuperación ante accidentes
  const [deletedBackups, setDeletedBackups] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_deleted_clients_backup_v1') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_deleted_clients_backup_v1', JSON.stringify(deletedBackups));
    } catch {}
  }, [deletedBackups]);

  // Programaciones de renovación por cliente
  const [schedulesByClient, setSchedulesByClient] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_client_maintenance_v1') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_client_maintenance_v1', JSON.stringify(schedulesByClient));
    } catch {}
  }, [schedulesByClient]);

  // Modales Registro Express & Alta Corporativa
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickClient, setQuickClient] = useState({
    name: '',
    rnc: '',
    ncfType: 'B01 (Crédito Fiscal)',
    tier: 'Estándar',
    channel: 'Registro Express Empleado',
    contactName: '',
    contactEmail: '',
    contactPhone: '+1 (809) 555-0100',
    mainService: 'Topología DMVPN + Doble ISP',
    dbEngine: 'PostgreSQL 16 (Clúster Estándar)',
    monthlyFee: 125000,
    activateImmediately: true
  });

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [formClient, setFormClient] = useState({
    name: '',
    rnc: '',
    ncfType: 'B01 (Crédito Fiscal)',
    tier: 'AAA',
    channel: 'Alta Corporativa',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    services: ['Topología DMVPN + Doble ISP', 'Sentinel SOC + BearTrap'],
    dbEngine: 'PostgreSQL 16 (Clúster Estándar)',
    monthlyFee: 250000,
    slaTarget: '99.95%',
    legal: { ndaSigned: false, pentestAuth: false, slaContract: false }
  });

  // Modales Edición, Ficha 360°, Firmas y Eliminación Protegida
  const [editingClient, setEditingClient] = useState(null);
  const [inspectingClient, setInspectingClient] = useState(null);
  const [legalModalClient, setLegalModalClient] = useState(null);

  const [deleteTargetClient, setDeleteTargetClient] = useState(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [backupsModalOpen, setBackupsModalOpen] = useState(false);

  // Programador de Renovación (va directo al Calendario de la Empresa)
  const [scheduleModalClient, setScheduleModalClient] = useState(null);
  const [schedTaskType, setSchedTaskType] = useState('Actualización Topología & Firmware');
  const [schedLastDate, setSchedLastDate] = useState(new Date().toISOString().slice(0, 10));
  const [schedIntervalDays, setSchedIntervalDays] = useState(30);
  const [schedAssignee, setSchedAssignee] = useState(employees[0]?.name || 'Wellington Pérez');
  const [alsoCreateTicket, setAlsoCreateTicket] = useState(false);

  // Mesa de Tickets SLA
  const [tckClientId, setTckClientId] = useState('');
  const [tckTitle, setTckTitle] = useState('');
  const [tckCategory, setTckCategory] = useState('Redes & Firmware');
  const [tckPriority, setTckPriority] = useState('P2 - Alta (4h SLA)');
  const [tckAssignee, setTckAssignee] = useState('');

  useEffect(() => {
    if (!tckClientId && clients.length > 0) setTckClientId(clients[0].id);
  }, [clients, tckClientId]);

  useEffect(() => {
    if (!tckAssignee && employees.length > 0) setTckAssignee(employees[0].name);
  }, [employees, tckAssignee]);

  const [closingTicket, setClosingTicket] = useState(null);
  const [rootCauseInput, setRootCauseInput] = useState('');
  const [resolutionInput, setResolutionInput] = useState('');
  const [evidenceFileName, setEvidenceFileName] = useState('');
  const [notifyClientOnClose, setNotifyClientOnClose] = useState(true);

  const filteredClients = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return clients.filter((c) => {
      const nameStr = String(c?.name || '').toLowerCase();
      const rncStr = String(c?.rnc || '').toLowerCase();
      const contactStr = String(c?.contactName || '').toLowerCase();
      const matchesSearch = !q || nameStr.includes(q) || rncStr.includes(q) || contactStr.includes(q);
      const clientStage = c?.stage || (c?.status === 'ACTIVO' ? 'ACTIVO' : 'CONTRATO PENDIENTE');
      const matchesStage = stageFilter === 'ALL' || clientStage === stageFilter;
      return matchesSearch && matchesStage;
    });
  }, [clients, searchTerm, stageFilter]);

  const handleQuickCreateSubmit = async (e) => {
    e.preventDefault();
    if (!quickClient.name.trim()) return;
    await addClient({
      name: quickClient.name.trim(),
      rnc: quickClient.rnc.trim() || '1-32-00000-1',
      ncfType: quickClient.ncfType,
      tier: quickClient.tier,
      channel: 'Registro Express',
      contactName: quickClient.contactName.trim() || 'Contacto Principal',
      contactEmail: quickClient.contactEmail.trim() || 'contacto@cliente.do',
      contactPhone: quickClient.contactPhone,
      services: [quickClient.mainService],
      dbEngine: quickClient.dbEngine,
      monthlyFee: Number(quickClient.monthlyFee) || 95000,
      slaTarget: '99.90%',
      legal: {
        ndaSigned: quickClient.activateImmediately,
        pentestAuth: quickClient.activateImmediately,
        slaContract: quickClient.activateImmediately,
        signedAt: quickClient.activateImmediately ? new Date().toISOString().slice(0, 10) : 'Pendiente firma'
      }
    });
    setQuickModalOpen(false);
    notify(`Cliente "${quickClient.name.trim()}" creado y guardado en base de datos.`);
    setQuickClient({
      name: '',
      rnc: '',
      ncfType: 'B01 (Crédito Fiscal)',
      tier: 'Estándar',
      channel: 'Registro Express Empleado',
      contactName: '',
      contactEmail: '',
      contactPhone: '+1 (809) 555-0100',
      mainService: 'Topología DMVPN + Doble ISP',
      dbEngine: 'PostgreSQL 16 (Clúster Estándar)',
      monthlyFee: 125000,
      activateImmediately: true
    });
  };

  const handleToggleService = (srv) => {
    setFormClient((prev) => ({
      ...prev,
      services: prev.services.includes(srv)
        ? prev.services.filter((s) => s !== srv)
        : [...prev.services, srv]
    }));
  };

  const handleFinishWizard = async () => {
    if (!formClient.name.trim() || !formClient.rnc.trim()) return;
    const isSpecialDb = formClient.dbEngine.includes('+25%');
    const finalFee = isSpecialDb
      ? Math.round(Number(formClient.monthlyFee) * 1.25)
      : Number(formClient.monthlyFee);

    await addClient({
      ...formClient,
      monthlyFee: finalFee,
      legal: {
        ...formClient.legal,
        signedAt:
          formClient.legal.ndaSigned && formClient.legal.pentestAuth && formClient.legal.slaContract
            ? new Date().toISOString().slice(0, 10)
            : 'Pendiente firma completa'
      }
    });
    setWizardOpen(false);
    setWizardStep(1);
    notify(`Alta Corporativa completada para "${formClient.name}".`);
  };

  const handleSaveEditedClient = async (e) => {
    e.preventDefault();
    if (!editingClient) return;
    await updateClientStageOrLegal(editingClient.id, {
      name: editingClient.name,
      rnc: editingClient.rnc,
      contactName: editingClient.contactName,
      contactEmail: editingClient.contactEmail,
      contactPhone: editingClient.contactPhone,
      dbEngine: editingClient.dbEngine,
      monthlyFee: Number(editingClient.monthlyFee) || 0,
      tier: editingClient.tier,
      stage: editingClient.stage,
      status: editingClient.stage
    });
    notify(`Cambios guardados en SQLite para "${editingClient.name}".`);
    setEditingClient(null);
  };

  // Eliminación segura con respaldo automático en bóveda y archivo JSON
  const handleConfirmProtectedDelete = async (e) => {
    e.preventDefault();
    if (!deleteTargetClient) return;
    if (deleteConfirmName.trim().toLowerCase() !== deleteTargetClient.name.trim().toLowerCase()) return;
    if (!deleteReason.trim()) return;

    const backupRecord = {
      backupId: `BKP-CLI-${Date.now().toString().slice(-6)}`,
      deletedAt: new Date().toLocaleString(),
      reason: deleteReason.trim(),
      clientData: { ...deleteTargetClient }
    };

    setDeletedBackups((prev) => [backupRecord, ...prev]);

    // Descargar copia de seguridad JSON automática
    try {
      const blob = new Blob([JSON.stringify(backupRecord, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Respaldo_Cliente_${deleteTargetClient.name.replace(/\s+/g, '_')}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}

    await deleteClient(deleteTargetClient.id);
    notify(`Cliente "${deleteTargetClient.name}" eliminado. Respaldo guardado en Bóveda y descargado.`, 'warn');
    setDeleteTargetClient(null);
    setDeleteConfirmName('');
    setDeleteReason('');
  };

  const handleRestoreDeletedClient = async (backup) => {
    const { id, ...cleanData } = backup.clientData;
    await addClient({
      ...cleanData,
      name: cleanData.name
    });
    setDeletedBackups((prev) => prev.filter((b) => b.backupId !== backup.backupId));
    notify(`Cliente "${cleanData.name}" restaurado exitosamente desde el respaldo.`);
  };

  // Guardar programación de renovación en el Calendario de la Empresa
  const handleSaveMaintenanceSchedule = async (e) => {
    e.preventDefault();
    if (!scheduleModalClient) return;
    const nextDue = addDaysToDate(schedLastDate, schedIntervalDays);
    const entry = {
      taskType: schedTaskType,
      lastUpdated: schedLastDate,
      intervalDays: Number(schedIntervalDays),
      nextDueDate: nextDue,
      assignee: schedAssignee || employees[0]?.name || 'Wellington Pérez'
    };

    setSchedulesByClient((prev) => ({
      ...prev,
      [scheduleModalClient.id]: entry
    }));

    // Registrar directamente en el Calendario Operativo de la empresa
    try {
      const existingEvents = JSON.parse(localStorage.getItem('titanium_scheduled_ops_v1') || '[]');
      existingEvents.unshift({
        id: `OPS-${Date.now().toString().slice(-5)}`,
        clientName: scheduleModalClient.name,
        title: `${schedTaskType} (Cada ${schedIntervalDays} días)`,
        date: nextDue,
        assignee: entry.assignee
      });
      localStorage.setItem('titanium_scheduled_ops_v1', JSON.stringify(existingEvents));
    } catch {}

    // Solo levanta ticket si el usuario marcó explícitamente la casilla opcional
    if (alsoCreateTicket) {
      await addTicket({
        clientId: scheduleModalClient.id,
        clientName: scheduleModalClient.name,
        title: `[Renovación Programada · ${nextDue}] ${schedTaskType}`,
        category: 'Redes & Firmware',
        priority: 'P3 - Media (8h SLA)',
        assignee: entry.assignee
      });
    }

    notify(`Renovación agendada en el Calendario de la Empresa para el ${nextDue}.`);
    setScheduleModalClient(null);
    setAlsoCreateTicket(false);
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!tckTitle.trim()) return;
    const targetCli = clients.find((c) => c.id === tckClientId) || clients[0];
    if (!targetCli) {
      notify('Crea al menos un cliente antes de abrir un ticket.', 'warn');
      return;
    }

    await addTicket({
      clientId: targetCli.id,
      clientName: targetCli.name,
      title: tckTitle.trim(),
      category: tckCategory,
      priority: tckPriority,
      assignee: tckAssignee || employees[0]?.name || 'Wellington Pérez'
    });
    setTckTitle('');
    notify(`Ticket SLA creado para ${targetCli.name} y guardado en base de datos.`);
  };

  const handleConfirmCloseTicket = async (e) => {
    e.preventDefault();
    if (!closingTicket || !rootCauseInput.trim() || !resolutionInput.trim()) return;
    const docTag = evidenceFileName ? ` [Acta Adjunta: ${evidenceFileName}]` : '';
    await resolveTicket(
      closingTicket.id,
      rootCauseInput.trim(),
      `${resolutionInput.trim()}${docTag}`
    );

    if (notifyClientOnClose) {
      const targetCli = clients.find((c) => c.name === closingTicket.clientName);
      try {
        const crmMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
        crmMails.unshift({
          id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
          category: 'CLIENTES',
          priority: 'Alta',
          stage: 'Entregado',
          relatedEntity: `${closingTicket.clientName} · Soporte SLA`,
          from: 'Operaciones NOC <noc@titanium.do>',
          to: targetCli?.contactEmail || 'cliente@empresa.do',
          subject: `Reporte de Resolución Ticket ${closingTicket.id}: ${closingTicket.title}`,
          date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
          body: `Estimado cliente,\n\nInformamos que el incidente "${closingTicket.title}" ha sido resuelto satisfactoriamente.\n\nCausa Raíz: ${rootCauseInput}\nSolución Aplicada: ${resolutionInput}${docTag}`,
          attachments: evidenceFileName ? [{ name: evidenceFileName, isImage: false }] : []
        });
        localStorage.setItem('titanium_crm_emails_v1', JSON.stringify(crmMails));
      } catch {}
    }

    notify(`Ticket ${closingTicket.id} cerrado y reporte enviado al historial del cliente.`);
    setClosingTicket(null);
    setRootCauseInput('');
    setResolutionInput('');
    setEvidenceFileName('');
  };

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto space-y-5 text-xs">
      <SemaforoClientes />
      <CotizacionesCRM />
      <CloudServiciosAdmin />
      {/* NOTIFICACIÓN DE CONFIRMACIÓN */}
      {toastMsg && (
        <div
          className={`p-3 rounded-xl border flex items-center justify-between ${
            toastMsg.type === 'warn'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          }`}
        >
          <span className="font-bold">{toastMsg.text}</span>
          <button onClick={() => setToastMsg(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ENCABEZADO */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold block">
            CRM Multi-Tenant · Cumplimiento Ley 53-07, 172-13 & DGII
          </span>
          <h1 className="text-xl font-extrabold text-white mt-0.5">
            Gestión de Clientes, Contratos, Renovaciones & Mesa SLA
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition ${
              activeTab === 'directory'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Cartera ({clients.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contracts_tickets')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 transition ${
              activeTab === 'contracts_tickets'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Contratos & Tickets ({tickets.filter((t) => t.status !== 'RESUELTO').length})</span>
          </button>

          {deletedBackups.length > 0 && (
            <button
              type="button"
              onClick={() => setBackupsModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1.5 hover:bg-amber-500/25 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Respaldos ({deletedBackups.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setQuickModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1.5 transition"
          >
            <Zap className="w-3.5 h-3.5" /> Registro Express
          </button>

          <button
            type="button"
            onClick={() => {
              setWizardStep(1);
              setWizardOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5 shadow-lg transition"
          >
            <Plus className="w-4 h-4" /> Alta Corporativa (4 Pasos)
          </button>
        </div>
      </div>

      {/* VISTA 1: DIRECTORIO MULTI-TENANT */}
      {activeTab === 'directory' && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por empresa, RNC o contacto técnico..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: 'Todos' },
                { id: 'ACTIVO', label: 'Activos en Producción' },
                { id: 'CONTRATO PENDIENTE', label: 'Pendiente Firma Legal' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    stageFilter === st.id
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              <button
                type="button"
                onClick={syncFromBackend}
                title="Sincronizar con SQLite"
                className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-emerald-300 text-[10px] flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Sync SQLite
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredClients.map((cli) => {
              const servicesList = Array.isArray(cli.services) ? cli.services : [];
              const clientStage = cli.stage || (cli.status === 'ACTIVO' ? 'ACTIVO' : 'CONTRATO PENDIENTE');
              const isLegalComplete =
                cli.legal?.ndaSigned && cli.legal?.pentestAuth && cli.legal?.slaContract;
              const maint = schedulesByClient[cli.id];

              return (
                <div
                  key={cli.id}
                  className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-400">{cli.id.slice(0, 10)}</span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-bold text-[10px]">
                            Tier {cli.tier || 'AAA'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              clientStage === 'ACTIVO'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {clientStage === 'ACTIVO' ? 'ACTIVO EN PRODUCCIÓN' : 'PENDIENTE FIRMA LEGAL'}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-white mt-1">{cli.name}</h3>
                        <span className="text-[11px] font-mono text-slate-400">
                          RNC: {cli.rnc} · {cli.ncfType} · Vía: {cli.channel}
                        </span>
                      </div>

                      <div className="text-right">
                        <strong className="text-sm font-extrabold text-emerald-400 font-mono block">
                          RD$ {Number(cli.monthlyFee || 0).toLocaleString('es-DO')}
                        </strong>
                        <span className="text-[10px] text-slate-500">Mensual · SLA {cli.slaTarget}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Contacto Principal</span>
                        <strong className="text-white block">{cli.contactName}</strong>
                        <span className="text-slate-400 text-[10px]">{cli.contactEmail}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Motor Base de Datos</span>
                        <strong className="text-purple-300 block">{cli.dbEngine}</strong>
                        <span className="text-slate-400 text-[10px]">{servicesList.length} servicios activos</span>
                      </div>
                    </div>

                    {/* Estado de Renovación Programada en Calendario */}
                    <div className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {maint ? (
                        <>
                          <span className="text-slate-300">
                            <strong className="text-sky-400">{maint.taskType}:</strong> Última{' '}
                            <code className="text-slate-200">{maint.lastUpdated}</code> → Próxima en Calendario{' '}
                            <code className="text-amber-300 font-bold">{maint.nextDueDate}</code>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setScheduleModalClient(cli);
                              setSchedTaskType(maint.taskType);
                              setSchedLastDate(maint.lastUpdated);
                              setSchedIntervalDays(maint.intervalDays);
                            }}
                            className="text-sky-400 hover:underline font-bold"
                          >
                            Cambiar Fecha
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="text-slate-500">Sin renovación periódica agendada en calendario</span>
                          <button
                            type="button"
                            onClick={() => setScheduleModalClient(cli)}
                            className="text-amber-300 hover:underline font-bold flex items-center gap-1"
                          >
                            <CalendarClock className="w-3.5 h-3.5" /> Agendar en Calendario
                          </button>
                        </>
                      )}
                    </div>

                    {/* Badges Legales */}
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      <span
                        className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${
                          cli.legal?.slaContract
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {cli.legal?.slaContract ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        Contrato SLA
                      </span>
                      <span
                        className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${
                          cli.legal?.ndaSigned
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {cli.legal?.ndaSigned ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        NDA Ley 172-13
                      </span>
                      <span
                        className={`px-2 py-1 rounded-lg border flex items-center gap-1 ${
                          cli.legal?.pentestAuth
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {cli.legal?.pentestAuth ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        Autorización Ley 53-07
                      </span>
                    </div>
                  </div>

                  {/* Barra de Acciones */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isLegalComplete && (
                        <button
                          type="button"
                          onClick={() => setLegalModalClient(cli)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-1 transition"
                        >
                          <FileSignature className="w-3.5 h-3.5" /> Validar Firmas
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInspectingClient(cli)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold flex items-center gap-1 transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Cuenta & BD
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTopology?.(cli.name)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold flex items-center gap-1 transition"
                      >
                        <Network className="w-3.5 h-3.5" /> Topología NOC
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingClient({ ...cli })}
                        title="Editar datos del cliente"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-slate-950 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTargetClient(cli);
                          setDeleteConfirmName('');
                          setDeleteReason('');
                        }}
                        title="Eliminar cliente con respaldo obligatorio"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-950 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VISTA 2: CONTRATOS, PROPUESTAS Y MESA DE TICKETS SLA */}
      {activeTab === 'contracts_tickets' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateTicket} className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              Abrir Ticket de Soporte Técnico / Solicitud de Cambio del Cliente
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <TitaniumSelect
                value={tckClientId}
                onChange={setTckClientId}
                options={clients.map((c) => ({ value: c.id, label: c.name }))}
              />
              <TitaniumSelect
                value={tckCategory}
                onChange={setTckCategory}
                options={[
                  { value: 'Redes & Firmware', label: 'Redes & Firmware' },
                  { value: 'Base de Datos (DBA)', label: 'Base de Datos (DBA)' },
                  { value: 'Ciberseguridad SOC', label: 'Ciberseguridad SOC' },
                  { value: 'Nueva Propuesta / Ampliación', label: 'Nueva Propuesta / Ampliación' }
                ]}
              />
              <TitaniumSelect
                value={tckPriority}
                onChange={setTckPriority}
                options={[
                  { value: 'P1 - Crítica (1h SLA)', label: 'P1 - Crítica (1h SLA)' },
                  { value: 'P2 - Alta (4h SLA)', label: 'P2 - Alta (4h SLA)' },
                  { value: 'P3 - Media (8h SLA)', label: 'P3 - Media (8h SLA)' }
                ]}
              />
              <TitaniumSelect
                value={tckAssignee}
                onChange={setTckAssignee}
                options={employees.map((e) => ({ value: e.name, label: `Asignar: ${e.name}` }))}
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={tckTitle}
                onChange={(e) => setTckTitle(e.target.value)}
                placeholder="Describe el requerimiento técnico o falla reportada..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold"
              >
                Generar Ticket SLA
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sky-400">{t.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        t.status === 'RESUELTO'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {t.status}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">{t.category}</span>
                    <span className="text-slate-400 font-semibold">{t.clientName}</span>
                  </div>
                  <strong className="text-sm text-white block">{t.title}</strong>
                  <span className="text-[11px] text-slate-400 block">
                    Ingeniero: <strong className="text-slate-200">{t.assignee}</strong> · Prioridad: {t.priority} · SLA:{' '}
                    <span className="font-mono text-amber-300">{t.slaRemaining}</span>
                  </span>

                  {t.status === 'RESUELTO' && (
                    <div className="mt-2 bg-slate-950 border border-emerald-500/20 rounded-xl p-2.5 text-[11px] space-y-0.5">
                      <div className="text-slate-300">
                        <strong>Causa Raíz:</strong> {t.rootCause}
                      </div>
                      <div className="text-emerald-400">
                        <strong>Solución Aplicada:</strong> {t.resolution}
                      </div>
                    </div>
                  )}
                </div>

                {t.status !== 'RESUELTO' && (
                  <button
                    type="button"
                    onClick={() => setClosingTicket(t)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold shrink-0"
                  >
                    Cerrar & Enviar Reporte al Cliente
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL DE ELIMINACIÓN BLINDADA DE CLIENTE CON RESPALDO AUTOMÁTICO */}
      {deleteTargetClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmProtectedDelete}
            className="w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-base font-extrabold">Confirmar Baja de Cliente</h3>
              </div>
              <button type="button" onClick={() => setDeleteTargetClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-[11px] space-y-1">
              <p>
                Estás a punto de eliminar a <strong>{deleteTargetClient.name}</strong> (RNC: {deleteTargetClient.rnc}).
              </p>
              <p className="text-emerald-300 font-semibold">
                ✓ Seguridad: Se generará y descargará automáticamente un respaldo completo JSON antes de borrarlo.
              </p>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                1. Escribe exactamente <strong className="text-white">{deleteTargetClient.name}</strong> para confirmar:
              </label>
              <input
                type="text"
                required
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={deleteTargetClient.name}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">2. Motivo administrativo de la baja *</label>
              <input
                type="text"
                required
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Ej. Fin de contrato / Fusión empresarial / Prueba..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetClient(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  deleteConfirmName.trim().toLowerCase() !== deleteTargetClient.name.trim().toLowerCase() ||
                  !deleteReason.trim()
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-extrabold"
              >
                Respaldar y Eliminar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL BÓVEDA DE RESPALDOS DE CLIENTES ELIMINADOS */}
      {backupsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-white">Bóveda de Respaldos de Clientes Eliminados</h3>
              <button onClick={() => setBackupsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {deletedBackups.map((b) => (
                <div key={b.backupId} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                  <div>
                    <strong className="text-white block">{b.clientData.name}</strong>
                    <span className="text-[11px] text-slate-400 block">
                      Eliminado: {b.deletedAt} · Motivo: {b.reason}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreDeletedClient(b)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CUENTA, SERVICIOS, BD Y FACTURACIÓN DEL CLIENTE (360°) */}
      {inspectingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                  Expediente Unificado Multi-Tenant · RNC {inspectingClient.rnc}
                </span>
                <h3 className="text-lg font-extrabold text-white">{inspectingClient.name}</h3>
              </div>
              <button onClick={() => setInspectingClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Database className="w-3.5 h-3.5 text-purple-400" /> Base de Datos
                </span>
                <strong className="text-white block mt-1">{inspectingClient.dbEngine}</strong>
                <span className="text-[10px] text-emerald-400">
                  {dbInstances.filter((d) => d.client === inspectingClient.name).length} instancia(s) vinculadas
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Receipt className="w-3.5 h-3.5 text-sky-400" /> Iguala Mensual
                </span>
                <strong className="text-emerald-400 font-mono text-sm block mt-1">
                  RD$ {Number(inspectingClient.monthlyFee || 0).toLocaleString()}
                </strong>
                <span className="text-[10px] text-slate-400">{inspectingClient.ncfType}</span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase">Contacto & Canal</span>
                <strong className="text-white block mt-1">{inspectingClient.contactName}</strong>
                <span className="text-[10px] text-slate-400">{inspectingClient.contactEmail}</span>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <span className="text-[11px] font-bold text-slate-300 block">Servicios Contratados Activos</span>
              <div className="flex flex-wrap gap-1.5">
                {(Array.isArray(inspectingClient.services) ? inspectingClient.services : []).map((srv) => (
                  <span key={srv} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                    ✓ {srv}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <span className="text-[11px] font-bold text-slate-300 block">Historial de Facturación del Cliente</span>
              {invoices.filter((i) => (i.client || i.clientName) === inspectingClient.name).length === 0 ? (
                <p className="text-slate-500">Sin facturas emitidas aún para este cliente.</p>
              ) : (
                <div className="space-y-1.5">
                  {invoices
                    .filter((i) => (i.client || i.clientName) === inspectingClient.name)
                    .map((inv) => (
                      <div key={inv.id} className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                        <span className="font-mono text-sky-300">{inv.ncfNumber} · {inv.concept}</span>
                        <span className="font-mono font-bold text-emerald-400">
                          RD$ {Number(inv.totalDop || 0).toLocaleString()} ({inv.status})
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROGRAMAR RENOVACIÓN DIRECTO AL CALENDARIO DE LA EMPRESA */}
      {scheduleModalClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveMaintenanceSchedule}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                  Calendario Operativo de la Empresa
                </span>
                <h3 className="text-sm font-extrabold text-white">{scheduleModalClient.name}</h3>
              </div>
              <button type="button" onClick={() => setScheduleModalClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Actividad a Programar</label>
              <TitaniumSelect
                value={schedTaskType}
                onChange={setSchedTaskType}
                options={[
                  { value: 'Actualización Topología & Firmware', label: 'Actualización Topología & Firmware' },
                  { value: 'Respaldo Golden Config & Backup BD', label: 'Respaldo Golden Config & Backup BD' },
                  { value: 'Renovación de Contrato & Auditoría SLA', label: 'Renovación de Contrato & Auditoría SLA' }
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Última Ejecución</label>
                <input
                  type="date"
                  value={schedLastDate}
                  onChange={(e) => setSchedLastDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Repetir cada (días)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={schedIntervalDays}
                  onChange={(e) => setSchedIntervalDays(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Responsable Asignado</label>
              <TitaniumSelect
                value={schedAssignee}
                onChange={setSchedAssignee}
                options={employees.map((e) => ({ value: e.name, label: e.name }))}
              />
            </div>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={alsoCreateTicket}
                onChange={(e) => setAlsoCreateTicket(e.target.checked)}
                className="accent-sky-500"
              />
              <span>Opcional: Abrir también un ticket en la mesa de soporte</span>
            </label>

            <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/30 text-[11px] text-sky-300">
              Se agendará en el <strong>Calendario de la Empresa</strong> para el día{' '}
              <strong>{addDaysToDate(schedLastDate, schedIntervalDays)}</strong>.
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold">
              Guardar en Calendario de Empresa
            </button>
          </form>
        </div>
      )}

      {/* MODAL: EDITAR CLIENTE */}
      {editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveEditedClient}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-extrabold text-white">Editar Expediente: {editingClient.name}</h3>
              <button type="button" onClick={() => setEditingClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Razón Social</label>
                <input
                  type="text"
                  value={editingClient.name}
                  onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">RNC</label>
                <input
                  type="text"
                  value={editingClient.rnc}
                  onChange={(e) => setEditingClient({ ...editingClient, rnc: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Contacto Principal</label>
                <input
                  type="text"
                  value={editingClient.contactName}
                  onChange={(e) => setEditingClient({ ...editingClient, contactName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Iguala Mensual (RD$)</label>
                <input
                  type="number"
                  value={editingClient.monthlyFee}
                  onChange={(e) => setEditingClient({ ...editingClient, monthlyFee: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Motor de Base de Datos</label>
              <TitaniumSelect
                value={editingClient.dbEngine}
                onChange={(val) => setEditingClient({ ...editingClient, dbEngine: val })}
                options={DB_CATALOG_OPTIONS}
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold">
              Guardar Cambios en SQLite
            </button>
          </form>
        </div>
      )}

      {/* MODAL 1: REGISTRO EXPRESS */}
      {quickModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleQuickCreateSubmit}
            className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-sky-400 font-bold">
                  Creación en 1 Paso · Guardado en SQLite
                </span>
                <h3 className="text-base font-extrabold text-white">Registro Express de Cliente</h3>
              </div>
              <button type="button" onClick={() => setQuickModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Nombre de la Empresa *</label>
                <input
                  type="text"
                  required
                  value={quickClient.name}
                  onChange={(e) => setQuickClient({ ...quickClient, name: e.target.value })}
                  placeholder="Ej. Grupo Ramos / Farmacias Carol"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">RNC Corporativo</label>
                <input
                  type="text"
                  value={quickClient.rnc}
                  onChange={(e) => setQuickClient({ ...quickClient, rnc: e.target.value })}
                  placeholder="1-01-XXXXX-X"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Contacto Principal</label>
                <input
                  type="text"
                  value={quickClient.contactName}
                  onChange={(e) => setQuickClient({ ...quickClient, contactName: e.target.value })}
                  placeholder="Nombre del encargado"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Correo Corporativo</label>
                <input
                  type="email"
                  value={quickClient.contactEmail}
                  onChange={(e) => setQuickClient({ ...quickClient, contactEmail: e.target.value })}
                  placeholder="correo@empresa.com.do"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Servicio Principal</label>
                <TitaniumSelect
                  value={quickClient.mainService}
                  onChange={(val) => setQuickClient({ ...quickClient, mainService: val })}
                  options={[
                    { value: 'Topología DMVPN + Doble ISP', label: 'Redes & Topología DMVPN' },
                    { value: 'Sentinel SOC + BearTrap', label: 'Ciberseguridad Sentinel SOC' },
                    { value: 'Fortress DB (Clúster Cifrado)', label: 'Gestión Base de Datos (DBA)' },
                    { value: 'Analítica & Data Mining KNIME', label: 'Data Mining KNIME' }
                  ]}
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Iguala Mensual (RD$)</label>
                <input
                  type="number"
                  value={quickClient.monthlyFee}
                  onChange={(e) => setQuickClient({ ...quickClient, monthlyFee: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={quickClient.activateImmediately}
                onChange={(e) => setQuickClient({ ...quickClient, activateImmediately: e.target.checked })}
                className="accent-emerald-500"
              />
              <span className="text-slate-300">
                Activar cliente directamente en producción (contratos base verificados)
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setQuickModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold"
              >
                Guardar Cliente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: ALTA CORPORATIVA EN 4 PASOS */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                  Alta Corporativa EWB · Paso {wizardStep} de 4
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {wizardStep === 1 && '1. Identidad Fiscal & Datos Corporativos (DGII)'}
                  {wizardStep === 2 && '2. Selección de Servicios Técnicos & Motor de Base de Datos'}
                  {wizardStep === 3 && '3. Blindaje Legal Obligatorio (Ley 53-07 & Ley 172-13)'}
                  {wizardStep === 4 && '4. Resumen Económico & Activación Multi-Tenant'}
                </h3>
              </div>
              <button onClick={() => setWizardOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Razón Social *</label>
                    <input
                      type="text"
                      value={formClient.name}
                      onChange={(e) => setFormClient({ ...formClient, name: e.target.value })}
                      placeholder="Nombre legal de la empresa"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">RNC / Cédula Fiscal *</label>
                    <input
                      type="text"
                      value={formClient.rnc}
                      onChange={(e) => setFormClient({ ...formClient, rnc: e.target.value })}
                      placeholder="1-01-XXXXX-X"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Tipo de Comprobante (NCF)</label>
                    <TitaniumSelect
                      value={formClient.ncfType}
                      onChange={(val) => setFormClient({ ...formClient, ncfType: val })}
                      options={[
                        { value: 'B01 (Crédito Fiscal)', label: 'B01 · Crédito Fiscal' },
                        { value: 'B14 (Régimen Especial)', label: 'B14 · Régimen Especial' },
                        { value: 'B15 (Gubernamental)', label: 'B15 · Gubernamental' }
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Clasificación de Cartera</label>
                    <TitaniumSelect
                      value={formClient.tier}
                      onChange={(val) => setFormClient({ ...formClient, tier: val })}
                      options={[
                        { value: 'AAA', label: 'Tier AAA (Corporativo 24/7)' },
                        { value: 'Especial', label: 'Tier Especial (PYME Avanzada)' },
                        { value: 'Estándar', label: 'Tier Estándar' }
                      ]}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Contacto Técnico / Legal</label>
                    <input
                      type="text"
                      value={formClient.contactName}
                      onChange={(e) => setFormClient({ ...formClient, contactName: e.target.value })}
                      placeholder="Nombre del responsable"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Correo Corporativo</label>
                    <input
                      type="email"
                      value={formClient.contactEmail}
                      onChange={(e) => setFormClient({ ...formClient, contactEmail: e.target.value })}
                      placeholder="correo@empresa.do"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="text-slate-400 block mb-2">Módulos Contratados</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {[
                      'Topología DMVPN + Doble ISP',
                      'Sentinel SOC + BearTrap',
                      'Fortress DB (Clúster Cifrado)',
                      'Analítica & Data Mining KNIME'
                    ].map((srv) => (
                      <button
                        key={srv}
                        type="button"
                        onClick={() => handleToggleService(srv)}
                        className={`p-3 rounded-xl border text-left font-bold flex items-center justify-between ${
                          formClient.services.includes(srv)
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span>{srv}</span>
                        {formClient.services.includes(srv) && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Motor de Base de Datos Requerido</label>
                  <TitaniumSelect
                    value={formClient.dbEngine}
                    onChange={(val) => setFormClient({ ...formClient, dbEngine: val })}
                    options={DB_CATALOG_OPTIONS}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Iguala Mensual Base (RD$)</label>
                  <input
                    type="number"
                    value={formClient.monthlyFee}
                    onChange={(e) => setFormClient({ ...formClient, monthlyFee: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-3">
                {[
                  {
                    key: 'slaContract',
                    title: 'Contrato Marco de Servicios Administrados (SLA & Facturación DGII)',
                    desc: 'Define tiempos de respuesta P1-P4, alcance técnico y penalidades.'
                  },
                  {
                    key: 'ndaSigned',
                    title: 'Acuerdo de Confidencialidad (NDA) & Ley 172-13 de Protección de Datos',
                    desc: 'Establece a EWB como encargado de tratamiento bajo cifrado AES-256.'
                  },
                  {
                    key: 'pentestAuth',
                    title: 'Autorización Expresa de Monitoreo & Seguridad (Ley 53-07 RD)',
                    desc: 'Autoriza legalmente a Sentinel SOC a inspeccionar tráfico y aislar intrusos.'
                  }
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={formClient.legal[item.key]}
                      onChange={(e) =>
                        setFormClient({
                          ...formClient,
                          legal: { ...formClient.legal, [item.key]: e.target.checked }
                        })
                      }
                      className="mt-1 accent-emerald-500"
                    />
                    <div>
                      <strong className="text-white block">{item.title}</strong>
                      <span className="text-slate-400 text-[11px]">{item.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {wizardStep === 4 && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Empresa:</span>
                  <strong className="text-white">
                    {formClient.name} ({formClient.rnc})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Motor Base de Datos:</span>
                  <strong className="text-purple-300">{formClient.dbEngine}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Estado Legal Inicial:</span>
                  <strong
                    className={
                      formClient.legal.ndaSigned &&
                      formClient.legal.pentestAuth &&
                      formClient.legal.slaContract
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {formClient.legal.ndaSigned &&
                    formClient.legal.pentestAuth &&
                    formClient.legal.slaContract
                      ? '100% Firmado -> Activo en Producción'
                      : 'Pendiente firma completa -> En Validación'}
                  </strong>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s - 1)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold"
                >
                  Anterior
                </button>
              ) : (
                <div />
              )}

              {wizardStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s + 1)}
                  disabled={wizardStep === 1 && (!formClient.name.trim() || !formClient.rnc.trim())}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-extrabold flex items-center gap-1"
                >
                  Siguiente <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishWizard}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
                >
                  Guardar & Aprovisionar Cliente
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA COMPLETAR FIRMAS LEGALES */}
      {legalModalClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-extrabold text-white">Validación Legal · {legalModalClient.name}</h3>
              <button onClick={() => setLegalModalClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-300">
              Confirma la recepción de las firmas digitales para activar este cliente en producción:
            </p>
            <button
              type="button"
              onClick={() => {
                updateClientStageOrLegal(legalModalClient.id, {
                  stage: 'ACTIVO',
                  status: 'ACTIVO',
                  legal: {
                    ndaSigned: true,
                    pentestAuth: true,
                    slaContract: true,
                    signedAt: new Date().toISOString().slice(0, 10)
                  }
                });
                notify(`Contratos validados para ${legalModalClient.name}. Estado: Activo en Producción.`);
                setLegalModalClient(null);
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold"
            >
              Validar Ley 53-07 + Ley 172-13 + SLA y Activar Cliente
            </button>
          </div>
        </div>
      )}

      {/* MODAL CIERRE POST-MORTEM DE TICKET */}
      {closingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmCloseTicket}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-extrabold text-white">Protocolo de Cierre · {closingTicket.id}</h3>
              <button type="button" onClick={() => setClosingTicket(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Causa Raíz del Incidente *</label>
              <input
                type="text"
                required
                value={rootCauseInput}
                onChange={(e) => setRootCauseInput(e.target.value)}
                placeholder="Ej. Tabla sin índice compuesto generaba bloqueo de lectura..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Acción Correctiva & Resolución *</label>
              <input
                type="text"
                required
                value={resolutionInput}
                onChange={(e) => setResolutionInput(e.target.value)}
                placeholder="Ej. Creado índice B-Tree en horario valle, latencia bajó a 4ms..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Adjuntar Documento / Evidencia Técnica</label>
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer hover:border-sky-500/40 text-sky-300">
                <Paperclip className="w-3.5 h-3.5" />
                <span className="truncate">{evidenceFileName || 'Seleccionar archivo de evidencia...'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setEvidenceFileName(e.target.files?.[0]?.name || '')}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={notifyClientOnClose}
                onChange={(e) => setNotifyClientOnClose(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Enviar reporte de solución directamente al correo CRM del cliente</span>
            </label>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold flex items-center justify-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> Cerrar Ticket & Reportar al Cliente
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClientesEnterprise;