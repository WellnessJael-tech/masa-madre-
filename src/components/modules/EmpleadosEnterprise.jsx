// src/components/modules/EmpleadosEnterprise.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Users, UserPlus, Award, Clock, Kanban, DollarSign,
  TrendingUp, ShieldCheck, CheckCircle2, AlertTriangle,
  Search, ChevronRight, X, Edit2, Trash2, FileText,
  MessageSquare, Mail, ShieldAlert, Calendar as CalendarIcon, RotateCcw
} from 'lucide-react';
import { ProyectosCPMPanel } from './ProyectosCPMPanel';
import { MiniWhatsappPanel, CorreoCrmPanel } from './ComunicacionEnterprise';
import { FacturacionNominaPanel, ProtocolosAdministrativosPanel } from './FacturacionYProtocolos';
import { CentroOperacionesYCarteras } from './CentroOperacionesYCarteras';
import { AuditoriaYMotoresPanel } from './AuditoriaYMotores';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';

const INITIAL_EMPLOYEES = [
  {
    id: 'EMP-001',
    name: 'Wellington Pérez',
    role: 'Administrador Principal / SOC Lead',
    department: 'Ciberseguridad & Redes',
    email: 'wellington.perez@titanium.do',
    phone: '+1 (809) 555-0194',
    cedula: '001-1849201-4',
    hireDate: '2022-03-15',
    payDate: '2026-11-30',
    paymentMethod: 'Banreservas',
    baseSalaryDop: 135000,
    bonusDop: 15000,
    points: 980,
    completionPct: 96,
    portfolioDop: 535000,
    activeCpmCode: 'PRJ-201',
    status: 'ACTIVO',
    workMode: 'Presencial / Campo',
    shift: 'Lunes a Viernes 08:00 AM - 05:00 PM',
    documents: [
      { id: 'DOC-1', name: 'Contrato_Indefinido_SOC_2022.pdf', type: 'Contrato', date: '2022-03-15', size: '1.2 MB' },
      { id: 'DOC-2', name: 'Certificacion_ISO27001_Auditor.pdf', type: 'Certificación', date: '2024-06-10', size: '3.4 MB' }
    ]
  },
  {
    id: 'EMP-002',
    name: 'David Ulloa',
    role: 'Ingeniero de Infraestructura WISP',
    department: 'Operaciones de Red',
    email: 'david.ulloa@titanium.do',
    phone: '+1 (809) 555-0248',
    cedula: '402-2910482-1',
    hireDate: '2023-08-01',
    payDate: '2026-11-30',
    paymentMethod: 'Banco Popular',
    baseSalaryDop: 85000,
    bonusDop: 8000,
    points: 840,
    completionPct: 84,
    portfolioDop: 410000,
    activeCpmCode: 'PRJ-201 (N2)',
    status: 'ACTIVO',
    workMode: 'En Campo / Torres',
    shift: 'Lunes a Sábado 08:30 AM - 05:30 PM',
    documents: [
      { id: 'DOC-3', name: 'Contrato_Ingeniero_WISP.pdf', type: 'Contrato', date: '2023-08-01', size: '980 KB' }
    ]
  },
  {
    id: 'EMP-003',
    name: 'Joana Rosario',
    role: 'Especialista de Ventas Enterprise',
    department: 'Comercial & Cuentas',
    email: 'joana.rosario@titanium.do',
    phone: '+1 (809) 555-0311',
    cedula: '001-1729304-8',
    hireDate: '2024-01-10',
    payDate: '2026-11-30',
    paymentMethod: 'BHD León',
    baseSalaryDop: 65000,
    bonusDop: 0,
    points: 690,
    completionPct: 72,
    portfolioDop: 360000,
    activeCpmCode: null,
    status: 'EN REVISION',
    workMode: 'Híbrido / Visitas',
    shift: 'Lunes a Viernes 09:00 AM - 06:00 PM',
    documents: [
      { id: 'DOC-4', name: 'Contrato_Ejecutiva_Cuentas.pdf', type: 'Contrato', date: '2024-01-10', size: '1.1 MB' }
    ]
  }
];

function enrichEmployee(emp, idx = 0) {
  return {
    email: `${String(emp.name || 'colaborador').toLowerCase().replace(/\s+/g, '.')}@titanium.do`,
    phone: '+1 (809) 555-0199',
    cedula: '001-0000000-0',
    hireDate: '2024-01-15',
    payDate: '2026-11-30',
    paymentMethod: 'Banreservas',
    bonusDop: 5000,
    points: 800 + (Number(emp.completionPct) || 80),
    portfolioDop: 350000 - idx * 45000,
    activeCpmCode: idx === 0 ? 'PRJ-201' : null,
    workMode: 'Presencial / Híbrido',
    shift: 'Lunes a Viernes 08:00 AM - 05:00 PM',
    documents: [
      {
        id: `DOC-${emp.id || idx}`,
        name: `Contrato_${String(emp.name || 'Empleado').replace(/\s+/g, '_')}.pdf`,
        type: 'Contrato',
        date: '2024-01-15',
        size: '1.1 MB'
      }
    ],
    ...emp,
    baseSalaryDop: Number(emp.baseSalaryDop) || 75000,
    completionPct: Number(emp.completionPct ?? 85)
  };
}

export const EmpleadosEnterprise = ({ initialTab = 'leaderboard', taxConfig, onUpdateTaxConfig }) => {
  const {
    employees: storeEmployees = [],
    saveEmployee,
    dbaDeleteRecord,
    invoices: storeInvoices = [],
    backendConnected,
    syncFromBackend
  } = useEwbStore();

  const [activeTab, setActiveTab] = useState(initialTab === 'team' ? 'leaderboard' : initialTab);
  const [localExtras, setLocalExtras] = useState({});

  const [deletedEmpBackups, setDeletedEmpBackups] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_deleted_employees_backup_v1') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_deleted_employees_backup_v1', JSON.stringify(deletedEmpBackups));
    } catch {}
  }, [deletedEmpBackups]);

  const employees = useMemo(() => {
    const source = storeEmployees.length > 0 ? storeEmployees : INITIAL_EMPLOYEES;
    return source.map((emp, idx) => enrichEmployee({ ...emp, ...(localExtras[emp.id] || {}) }, idx));
  }, [storeEmployees, localExtras]);

  const [taxRatePct, setTaxRatePct] = useState(taxConfig?.tssRate ?? 5.91);
  const [liveChatAlerts, setLiveChatAlerts] = useState([]);
  const [liveEmailAlerts, setLiveEmailAlerts] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [cpmStatusFilter, setCpmStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('points');

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState(null);

  // Modal de Eliminación Protegida de Colaborador
  const [deleteTargetEmp, setDeleteTargetEmp] = useState(null);
  const [deleteEmpConfirmName, setDeleteEmpConfirmName] = useState('');
  const [deleteEmpReason, setDeleteEmpReason] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    role: '',
    department: 'Ciberseguridad & Redes',
    email: '',
    phone: '',
    cedula: '',
    hireDate: '2026-11-16',
    payDate: '2026-11-30',
    paymentMethod: 'Banreservas',
    baseSalaryDop: '75000',
    bonusDop: '5000',
    completionPct: '85',
    portfolioDop: '250000',
    shift: 'Lunes a Viernes 08:00 AM - 05:00 PM'
  });

  useEffect(() => {
    if (selectedEmployee) {
      const updated = employees.find((e) => e.id === selectedEmployee.id);
      if (updated) setSelectedEmployee(updated);
    }
  }, [employees, selectedEmployee]);

  const filteredEmployees = useMemo(() => {
    return employees
      .filter((emp) => {
        const matchSearch =
          emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          emp.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
          emp.department.toLowerCase().includes(searchQuery.toLowerCase());
        const matchDept = deptFilter === 'ALL' || emp.department === deptFilter;
        const matchCpm =
          cpmStatusFilter === 'ALL' ||
          (cpmStatusFilter === 'CON_CPM' && Boolean(emp.activeCpmCode)) ||
          (cpmStatusFilter === 'SIN_CPM' && !emp.activeCpmCode);
        return matchSearch && matchDept && matchCpm;
      })
      .sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));
  }, [employees, searchQuery, deptFilter, cpmStatusFilter, sortBy]);

  const openCreateModal = () => {
    setEditingEmployeeId(null);
    setFormData({
      name: '',
      role: '',
      department: 'Ciberseguridad & Redes',
      email: '',
      phone: '',
      cedula: '',
      hireDate: '2026-11-16',
      payDate: '2026-11-30',
      paymentMethod: 'Banreservas',
      baseSalaryDop: '75000',
      bonusDop: '5000',
      completionPct: '85',
      portfolioDop: '250000',
      shift: 'Lunes a Viernes 08:00 AM - 05:00 PM'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (emp, e) => {
    if (e) e.stopPropagation();
    setEditingEmployeeId(emp.id);
    setFormData({
      name: emp.name,
      role: emp.role,
      department: emp.department,
      email: emp.email || '',
      phone: emp.phone || '',
      cedula: emp.cedula || '',
      hireDate: emp.hireDate || '2026-01-15',
      payDate: emp.payDate || '2026-11-30',
      paymentMethod: emp.paymentMethod || 'Banreservas',
      baseSalaryDop: String(emp.baseSalaryDop || 75000),
      bonusDop: String(emp.bonusDop || 0),
      completionPct: String(emp.completionPct ?? 80),
      portfolioDop: String(emp.portfolioDop || 200000),
      shift: emp.shift || 'Lunes a Viernes 08:00 AM - 05:00 PM'
    });
    setIsModalOpen(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.role) return;

    const pct = Math.min(100, Math.max(0, Number(formData.completionPct) || 80));
    const dbRecord = {
      ...(editingEmployeeId ? { id: editingEmployeeId } : {}),
      name: formData.name.trim(),
      role: formData.role.trim(),
      department: formData.department,
      baseSalaryDop: Number(formData.baseSalaryDop) || 75000,
      completionPct: pct,
      status: pct >= 80 ? 'ACTIVO' : 'EN REVISION'
    };

    const saved = await saveEmployee(dbRecord);
    const targetId = saved?.id || editingEmployeeId;

    if (targetId) {
      setLocalExtras((prev) => ({
        ...prev,
        [targetId]: {
          email: formData.email || `${formData.name.toLowerCase().replace(/\s+/g, '.')}@titanium.do`,
          phone: formData.phone || '+1 (809) 555-0199',
          cedula: formData.cedula || '001-0000000-0',
          hireDate: formData.hireDate,
          payDate: formData.payDate,
          paymentMethod: formData.paymentMethod,
          bonusDop: Number(formData.bonusDop) || 0,
          portfolioDop: Number(formData.portfolioDop) || 200000,
          shift: formData.shift
        }
      }));
    }

    setIsModalOpen(false);
  };

  // Eliminación blindada de colaborador con respaldo automático
  const handleConfirmDeleteEmployee = async (e) => {
    e.preventDefault();
    if (!deleteTargetEmp) return;
    if (deleteEmpConfirmName.trim().toLowerCase() !== deleteTargetEmp.name.trim().toLowerCase()) return;
    if (!deleteEmpReason.trim()) return;

    const backup = {
      backupId: `BKP-EMP-${Date.now().toString().slice(-6)}`,
      deletedAt: new Date().toLocaleString(),
      reason: deleteEmpReason.trim(),
      empData: { ...deleteTargetEmp }
    };

    setDeletedEmpBackups((prev) => [backup, ...prev]);

    try {
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Respaldo_Colaborador_${deleteTargetEmp.name.replace(/\s+/g, '_')}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}

    if (selectedEmployee?.id === deleteTargetEmp.id) setSelectedEmployee(null);
    await dbaDeleteRecord('employee', deleteTargetEmp.id);

    setDeleteTargetEmp(null);
    setDeleteEmpConfirmName('');
    setDeleteEmpReason('');
  };

  const handleRestoreEmployee = async (backup) => {
    const { id, ...clean } = backup.empData;
    await saveEmployee({
      name: clean.name,
      role: clean.role,
      department: clean.department,
      baseSalaryDop: clean.baseSalaryDop,
      completionPct: clean.completionPct,
      status: clean.status || 'ACTIVO'
    });
    setDeletedEmpBackups((prev) => prev.filter((b) => b.backupId !== backup.backupId));
  };

  const handleTaxUpdate = (newRate) => {
    setTaxRatePct(newRate);
    if (onUpdateTaxConfig && taxConfig) {
      onUpdateTaxConfig({ ...taxConfig, tssRate: newRate });
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* HEADER SUPERIOR Y NAVEGACIÓN PRINCIPAL */}
      <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/20 to-emerald-500/20 border border-sky-500/30 flex items-center justify-center shadow-lg">
            <Award className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">Gestión Operativa de Personal & Proyectos</h1>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  backendConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                {backendConnected ? '● SQLite DB Sincronizado' : '○ Modo Local'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Titanium Core ERP · Control 360°, Ruta Crítica CPM, Calendario, Nómina & Auditoría
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {deletedEmpBackups.length > 0 && (
            <button
              type="button"
              onClick={() => handleRestoreEmployee(deletedEmpBackups[0])}
              title="Restaurar último colaborador eliminado"
              className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center gap-1.5 hover:bg-amber-500/25 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar ({deletedEmpBackups.length})
            </button>
          )}
          <button
            onClick={openCreateModal}
            className="px-4 py-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Registrar Colaborador</span>
          </button>
        </div>

        {/* PESTAÑAS PRINCIPALES */}
        <div className="w-full flex flex-wrap items-center gap-1.5 pt-1">
          {[
            { id: 'leaderboard', label: 'Colaboradores 360°', icon: Award, activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
            { id: 'kanban', label: 'Proyectos & Ruta Crítica', icon: Kanban, activeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
            { id: 'asistencia', label: 'Calendario & Carteras', icon: Clock, activeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40' },
            { id: 'nomina', label: 'Nómina & Bóveda', icon: DollarSign, activeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/40' },
            { id: 'chat', label: 'Chat Operativo', icon: MessageSquare, activeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
            { id: 'correo', label: 'Correo & Avisos', icon: Mail, activeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40' },
            { id: 'auditoria', label: 'Auditoría & Motores', icon: ShieldCheck, activeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
            { id: 'protocolos', label: 'Protocolos (COERA)', icon: ShieldAlert, activeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40' }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                  isActive
                    ? tab.activeClass
                    : 'bg-slate-800/40 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VISTA 1: COLABORADORES 360° */}
      {activeTab === 'leaderboard' && (
        <div className="flex-1 p-6 overflow-y-auto space-y-5">
          <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Buscar colaborador..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TitaniumSelect
                value={deptFilter}
                onChange={setDeptFilter}
                className="w-48"
                options={[
                  { value: 'ALL', label: 'Área: Todas' },
                  { value: 'Ciberseguridad & Redes', label: 'Ciberseguridad & Redes' },
                  { value: 'Operaciones de Red', label: 'Operaciones de Red' },
                  { value: 'Comercial & Cuentas', label: 'Comercial & Cuentas' },
                  { value: 'Administración & Finanzas', label: 'Administración & Finanzas' }
                ]}
              />

              <TitaniumSelect
                value={cpmStatusFilter}
                onChange={setCpmStatusFilter}
                className="w-48"
                options={[
                  { value: 'ALL', label: 'Ruta Crítica: Todas' },
                  { value: 'CON_CPM', label: 'Con CPM Asignado' },
                  { value: 'SIN_CPM', label: 'Sin CPM Activo' }
                ]}
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {[
                { key: 'completionPct', label: '% Alcanzado' },
                { key: 'portfolioDop', label: 'Cartera (RD$)' },
                { key: 'points', label: 'Puntos / SOC' }
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setSortBy(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    sortBy === opt.key ? 'bg-purple-500 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredEmployees.map((emp, index) => {
              const pct = emp.completionPct ?? 80;
              const meets80 = pct >= 80;
              return (
                <div
                  key={emp.id}
                  onClick={() => setSelectedEmployee(emp)}
                  className="bg-slate-900/90 border border-slate-800/90 hover:border-sky-500/40 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 cursor-pointer transition group shadow-lg"
                >
                  <div className="flex items-center gap-3.5 min-w-[260px]">
                    <span className="text-xs font-mono font-bold text-slate-500 w-5">#{index + 1}</span>
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-sm text-sky-400">
                      {emp.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-white group-hover:text-sky-400 transition">{emp.name}</h3>
                        {emp.activeCpmCode ? (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                            CPM: {emp.activeCpmCode}
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                            Disponible CPM
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {emp.role} · <span className="text-slate-500">{emp.department}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 min-w-[200px] max-w-md space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className={meets80 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                        {pct}% Cumplimiento {pct >= 95 ? '· Bono Extra' : meets80 ? '· Meta 80%' : '· Bajo 80%'}
                      </span>
                      <span className="text-slate-300 font-mono font-bold">
                        Salario: RD$ {Number(emp.baseSalaryDop).toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          meets80
                            ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                            : 'bg-gradient-to-r from-rose-600 to-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab('asistencia');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-[11px] font-semibold hidden xl:flex items-center gap-1"
                    >
                      <CalendarIcon className="w-3 h-3" /> Agenda
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTab('nomina');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[11px] font-semibold hidden xl:flex items-center gap-1"
                    >
                      <DollarSign className="w-3 h-3" /> Facturar
                    </button>

                    <span className="px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-300 text-xs font-bold border border-purple-500/20">
                      {emp.points} pts
                    </span>

                    <button
                      onClick={(e) => openEditModal(emp, e)}
                      title="Editar expediente"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-sky-500/20 text-slate-400 hover:text-sky-400 transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTargetEmp(emp);
                        setDeleteEmpConfirmName('');
                        setDeleteEmpReason('');
                      }}
                      title="Dar de baja con respaldo"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-sky-400 transition" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'kanban' && <ProyectosCPMPanel employees={employees} />}

      {activeTab === 'asistencia' && (
        <CentroOperacionesYCarteras
          employees={employees}
          onNavigateToTab={(tabId) => setActiveTab(tabId)}
        />
      )}

      {activeTab === 'nomina' && (
        <FacturacionNominaPanel
          employees={employees}
          invoices={storeInvoices}
          taxRatePct={taxRatePct}
          onInvoiceCreated={async () => {
            if (syncFromBackend) await syncFromBackend();
          }}
          onDispatchNotifications={({ emp, netTotal, payDate }) => {
            const chatMsg = {
              id: Date.now(),
              targetId: emp.id,
              sender: 'Sistema Nómina Titanium',
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              text: `Comprobante B11 emitido por RD$ ${netTotal.toLocaleString()} (Corte ${payDate}). Transferido vía ${emp.paymentMethod} y descontado en Contabilidad.`
            };

            const emailMsg = {
              id: `MAIL-${Date.now().toString().slice(-4)}`,
              category: 'NOMINA_80',
              priority: 'Normal',
              stage: 'Entregado',
              relatedEntity: emp.name,
              from: 'nomina@titanium.do',
              to: emp.email,
              subject: `Comprobante de Pago Procesado · RD$ ${netTotal.toLocaleString()}`,
              date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
              body: `Estimado/a ${emp.name},\n\nSu liquidación neta de RD$ ${netTotal.toLocaleString()} correspondiente al corte ${payDate} ha sido transferida a ${emp.paymentMethod} y archivada en la Bóveda Drive.`,
              attachments: [{ name: `Comprobante_Nomina_${emp.id}_${payDate}.pdf`, isImage: false }]
            };

            setLiveChatAlerts((prev) => [...prev, chatMsg]);
            setLiveEmailAlerts((prev) => [emailMsg, ...prev]);

            try {
              const chatHist = JSON.parse(localStorage.getItem('titanium_chat_history_v1') || '{}');
              chatHist[emp.id] = [...(chatHist[emp.id] || []), chatMsg];
              localStorage.setItem('titanium_chat_history_v1', JSON.stringify(chatHist));

              const crmMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
              crmMails.unshift(emailMsg);
              localStorage.setItem('titanium_crm_emails_v1', JSON.stringify(crmMails));
            } catch {}
          }}
        />
      )}

      {activeTab === 'chat' && (
        <MiniWhatsappPanel employees={employees} externalMessages={liveChatAlerts} />
      )}

      {activeTab === 'correo' && (
        <CorreoCrmPanel employees={employees} externalEmails={liveEmailAlerts} />
      )}

      {activeTab === 'auditoria' && (
        <AuditoriaYMotoresPanel taxRatePct={taxRatePct} onUpdateTaxRate={handleTaxUpdate} />
      )}

      {activeTab === 'protocolos' && <ProtocolosAdministrativosPanel />}

      {/* MODAL DE ELIMINACIÓN BLINDADA DE COLABORADOR */}
      {deleteTargetEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmDeleteEmployee}
            className="w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-rose-400">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="text-base font-extrabold">Confirmar Baja de Colaborador</h3>
              </div>
              <button type="button" onClick={() => setDeleteTargetEmp(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-[11px] space-y-1">
              <p>
                Vas a dar de baja a <strong>{deleteTargetEmp.name}</strong> ({deleteTargetEmp.role}).
              </p>
              <p className="text-emerald-300 font-semibold">
                ✓ Seguridad: Se descargará y guardará un respaldo completo de su expediente antes de eliminar.
              </p>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">
                1. Escribe exactamente <strong className="text-white">{deleteTargetEmp.name}</strong> para confirmar:
              </label>
              <input
                type="text"
                required
                value={deleteEmpConfirmName}
                onChange={(e) => setDeleteEmpConfirmName(e.target.value)}
                placeholder={deleteTargetEmp.name}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">2. Motivo de salida / baja *</label>
              <input
                type="text"
                required
                value={deleteEmpReason}
                onChange={(e) => setDeleteEmpReason(e.target.value)}
                placeholder="Ej. Renuncia voluntaria / Fin de contrato..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetEmp(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  deleteEmpConfirmName.trim().toLowerCase() !== deleteTargetEmp.name.trim().toLowerCase() ||
                  !deleteEmpReason.trim()
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-extrabold"
              >
                Respaldar y Dar de Baja
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL EXPEDIENTE 360° */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl h-full bg-slate-900 border-l border-slate-800 p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono text-sky-400">
                  {selectedEmployee.id} · Cédula: {selectedEmployee.cedula || 'N/A'}
                </span>
                <h2 className="text-xl font-bold text-white">{selectedEmployee.name}</h2>
                <p className="text-xs text-slate-400">
                  {selectedEmployee.role} - {selectedEmployee.department}
                </p>
              </div>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-500 block">Ingreso</span>
                <strong className="text-white">{selectedEmployee.hireDate || '2024-01-15'}</strong>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-500 block">Día de Pago</span>
                <strong className="text-emerald-400">{selectedEmployee.payDate || '2026-11-30'}</strong>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-500 block">Método Pago</span>
                <strong className="text-sky-400">{selectedEmployee.paymentMethod || 'Banreservas'}</strong>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-500 block">Cumplimiento</span>
                <strong className={(selectedEmployee.completionPct ?? 80) >= 80 ? 'text-emerald-400' : 'text-rose-400'}>
                  {selectedEmployee.completionPct ?? 80}% (Min 80%)
                </strong>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                Expediente Digital & Contratos
              </h4>
              <div className="space-y-2">
                {(selectedEmployee.documents || []).map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-sky-400" />
                      <div>
                        <p className="font-semibold text-white">{doc.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {doc.type} · Subido: {doc.date} · {doc.size}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR / EDITAR COLABORADOR */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveEmployee}
            className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">
                {editingEmployeeId ? 'Editar Expediente de Colaborador' : 'Registrar Nuevo Colaborador Enterprise'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Cargo / Puesto *</label>
                <input
                  type="text"
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Departamento</label>
                <TitaniumSelect
                  value={formData.department}
                  onChange={(val) => setFormData({ ...formData, department: val })}
                  options={[
                    { value: 'Ciberseguridad & Redes', label: 'Ciberseguridad & Redes' },
                    { value: 'Operaciones de Red', label: 'Operaciones de Red' },
                    { value: 'Comercial & Cuentas', label: 'Comercial & Cuentas' },
                    { value: 'Administración & Finanzas', label: 'Administración & Finanzas' }
                  ]}
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Cédula / ID</label>
                <input
                  type="text"
                  value={formData.cedula}
                  onChange={(e) => setFormData({ ...formData, cedula: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Banco / Método de Pago</label>
                <TitaniumSelect
                  value={formData.paymentMethod}
                  onChange={(val) => setFormData({ ...formData, paymentMethod: val })}
                  options={[
                    { value: 'Banreservas', label: 'Banreservas' },
                    { value: 'Banco Popular', label: 'Banco Popular' },
                    { value: 'BHD León', label: 'BHD León' }
                  ]}
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Sueldo Base (RD$)</label>
                <input
                  type="number"
                  value={formData.baseSalaryDop}
                  onChange={(e) => setFormData({ ...formData, baseSalaryDop: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Bono Mensual (RD$)</label>
                <input
                  type="number"
                  value={formData.bonusDop}
                  onChange={(e) => setFormData({ ...formData, bonusDop: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">% Cumplimiento Meta (Min 80%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.completionPct}
                  onChange={(e) => setFormData({ ...formData, completionPct: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Cartera Asignada (RD$)</label>
                <input
                  type="number"
                  value={formData.portfolioDop}
                  onChange={(e) => setFormData({ ...formData, portfolioDop: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Horario / Turno</label>
                <input
                  type="text"
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold"
              >
                {editingEmployeeId ? 'Guardar Cambios' : 'Registrar Colaborador'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default EmpleadosEnterprise;