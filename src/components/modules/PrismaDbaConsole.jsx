// src/components/modules/PrismaDbaConsole.jsx
import React, { useState, useMemo } from 'react';
import { useEwbStore } from '../../context/EwbStoreContext';
import {
  Database, Search, Trash2, Edit3, Save, X, ShieldAlert,
  CheckCircle2, ExternalLink, Filter, ChevronLeft, ChevronRight,
  SlidersHorizontal, Code2, Table as TableIcon, RefreshCw
} from 'lucide-react';

const TABLES = [
  { key: 'client', label: 'Clientes', storeKey: 'clients', primaryField: 'name', secondaryField: 'rnc', badgeField: 'status' },
  { key: 'employee', label: 'Empleados', storeKey: 'employees', primaryField: 'name', secondaryField: 'role', badgeField: 'status' },
  { key: 'invoice', label: 'Facturas DGII', storeKey: 'invoices', primaryField: 'clientName', secondaryField: 'ncfNumber', badgeField: 'status' },
  { key: 'expense', label: 'Gastos CxP', storeKey: 'expenses', primaryField: 'vendor', secondaryField: 'ncfRef', badgeField: 'status' },
  { key: 'dbInstance', label: 'Clusters DB', storeKey: 'dbInstances', primaryField: 'client', secondaryField: 'engine', badgeField: 'encryptionDefault' },
  { key: 'sentinelIncident', label: 'Auditoría SOC', storeKey: 'sentinelIncidents', primaryField: 'type', secondaryField: 'affected', badgeField: 'status' },
];

const PAGE_SIZE = 8;

export function PrismaDbaConsole() {
  const store = useEwbStore();
  const { authUser, dbaUpdateRecord, dbaDeleteRecord, syncFromBackend } = store;

  const [selectedTable, setSelectedTable] = useState(TABLES[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Modal Inspector / Editor
  const [inspectedRow, setInspectedRow] = useState(null);
  const [editMode, setEditMode] = useState('form'); // 'form' | 'json'
  const [formDraft, setFormDraft] = useState({});
  const [jsonDraft, setJsonDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const isDba = authUser?.role === 'ADMIN';
  const rawRows = store[selectedTable.storeKey] || [];

  // Estados únicos disponibles en la tabla actual para el filtro rápido
  const availableStatuses = useMemo(() => {
    const set = new Set(rawRows.map((r) => r[selectedTable.badgeField]).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [rawRows, selectedTable]);

  // Filtrado instantáneo escalable a cientos de registros
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawRows.filter((row) => {
      if (statusFilter !== 'ALL' && row[selectedTable.badgeField] !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return Object.values(row).some((val) =>
        String(val ?? '').toLowerCase().includes(q)
      );
    });
  }, [rawRows, searchQuery, statusFilter, selectedTable]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleSelectTable = (t) => {
    setSelectedTable(t);
    setSearchQuery('');
    setStatusFilter('ALL');
    setPage(1);
    setInspectedRow(null);
    setFeedback(null);
  };

  const openInspector = (row) => {
    setInspectedRow(row);
    setEditMode('form');
    setFormDraft({ ...row });
    setJsonDraft(JSON.stringify(row, null, 2));
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!inspectedRow) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = editMode === 'json' ? JSON.parse(jsonDraft) : formDraft;
      await dbaUpdateRecord(selectedTable.key, inspectedRow.id, payload);
      setInspectedRow(null);
      setFeedback({ type: 'ok', text: `Registro ${inspectedRow.id} actualizado en SQLite.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (
      !window.confirm(
        `¿Confirmas purgar el registro "${row[selectedTable.primaryField] || row.id}" de ${selectedTable.label}?\nEsta operación quedará registrada en Sentinel SOC.`
      )
    ) {
      return;
    }
    try {
      await dbaDeleteRecord(selectedTable.key, row.id);
      if (inspectedRow?.id === row.id) setInspectedRow(null);
      setFeedback({ type: 'ok', text: `Registro ${row.id} purgado y auditado en Sentinel.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const editableFields = inspectedRow
    ? Object.keys(formDraft).filter(
        (k) => !['id', 'createdAt', 'updatedAt', 'password'].includes(k)
      )
    : [];

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      {/* Cabecera Corporativa del Studio */}
      <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
            <Database className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold text-white tracking-tight">
                DBA Engineering Studio · Prisma ORM
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-sky-500/10 border border-sky-500/30 text-sky-300 text-[10px] font-mono">
                SQLite dev.db
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Inspección quirúrgica, búsqueda indexada y auditoría RBAC ({authUser?.role})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {syncFromBackend && (
            <button
              onClick={syncFromBackend}
              title="Sincronizar con SQLite"
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
              <span>Refrescar</span>
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              const studioUrl = 'http://localhost:5555';
              try {
                await fetch(studioUrl, { mode: 'no-cors' });
                window.open(studioUrl, '_blank', 'noopener,noreferrer');
              } catch {
                setFeedback({
                  type: 'err',
                  text: 'Prisma Studio aún no está activo en :5555. Ejecuta en terminal: npm run dev:all'
                });
              }
            }}
            title="Abre Prisma Studio en el puerto 5555"
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <span>Abrir Prisma Studio (:5555)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Selector de Tablas + Barra de Búsqueda y Filtro */}
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Tabs de Entidades */}
          <div className="flex flex-wrap gap-1.5">
            {TABLES.map((t) => {
              const count = (store[t.storeKey] || []).length;
              const active = selectedTable.key === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => handleSelectTable(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-extrabold shadow-sm shadow-sky-500/25'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Buscador + Filtro */}
          <div className="flex items-center gap-2 flex-1 min-w-[260px] max-w-md">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`Buscar en ${selectedTable.label} por nombre, ID, RNC...`}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            {availableStatuses.length > 1 && (
              <div className="relative">
                <Filter className="w-3 h-3 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-xl pl-7 pr-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
                >
                  {availableStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st === 'ALL' ? 'Todos' : st}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {!isDba && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              Vista de solo lectura: tu rol ({authUser?.role}) no tiene privilegios de edición o borrado DBA.
            </span>
          </div>
        )}

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
            <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tabla Limpia y Compacta (Sin barras horizontales de JSON) */}
        <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-bold">ID Registro</th>
                <th className="py-3 px-4 font-bold">Entidad / Descripción</th>
                <th className="py-3 px-4 font-bold hidden md:table-cell">Referencia Técnica</th>
                <th className="py-3 px-4 font-bold">Estado</th>
                <th className="py-3 px-4 font-bold text-right">Acciones DBA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No se encontraron registros que coincidan con "{searchQuery}".
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-900/70 transition-colors group"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] text-sky-400">
                      {row.id.slice(0, 12)}…
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {row[selectedTable.primaryField] || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[11px] hidden md:table-cell">
                      {row[selectedTable.secondaryField] || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 border border-slate-700 text-slate-300">
                        {row[selectedTable.badgeField] || 'REGISTRADO'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openInspector(row)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-500/40 text-sky-300 font-semibold flex items-center gap-1 transition"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>{isDba ? 'Inspeccionar' : 'Ver'}</span>
                        </button>
                        {isDba && (
                          <button
                            onClick={() => handleDelete(row)}
                            title="Eliminar registro"
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-rose-400 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span>
            Mostrando <strong className="text-white">{paginatedRows.length}</strong> de{' '}
            <strong className="text-white">{filteredRows.length}</strong> registros
          </span>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 disabled:opacity-40 hover:border-slate-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px]">
              Página {currentPage} / {totalPages}
            </span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 disabled:opacity-40 hover:border-slate-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL INSPECTOR / EDITOR LIMPIO (Solo se abre cuando el DBA hace clic en un registro) */}
      {inspectedRow && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Inspector de Registro · {selectedTable.label}
                </h3>
                <p className="text-[11px] font-mono text-sky-400">{inspectedRow.id}</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-0.5 flex text-[11px]">
                  <button
                    onClick={() => setEditMode('form')}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold ${
                      editMode === 'form' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    <TableIcon className="w-3 h-3" /> Campos
                  </button>
                  <button
                    onClick={() => {
                      setJsonDraft(JSON.stringify(formDraft, null, 2));
                      setEditMode('json');
                    }}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold ${
                      editMode === 'json' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                    }`}
                  >
                    <Code2 className="w-3 h-3" /> JSON
                  </button>
                </div>

                <button
                  onClick={() => setInspectedRow(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {editMode === 'form' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {editableFields.map((key) => {
                    const val = formDraft[key];
                    const isArray = Array.isArray(val);
                    const isNumber = typeof val === 'number';
                    return (
                      <div key={key} className={isArray ? 'sm:col-span-2' : ''}>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          {key}
                        </label>
                        <input
                          type={isNumber ? 'number' : 'text'}
                          disabled={!isDba}
                          value={isArray ? val.join(', ') : val ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setFormDraft((prev) => ({
                              ...prev,
                              [key]: isArray
                                ? raw.split(',').map((s) => s.trim()).filter(Boolean)
                                : isNumber
                                ? Number(raw)
                                : raw,
                            }));
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500 disabled:opacity-60"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  rows={12}
                  disabled={!isDba}
                  value={jsonDraft}
                  onChange={(e) => setJsonDraft(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-emerald-300 focus:outline-none focus:border-sky-500"
                />
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              {isDba ? (
                <button
                  onClick={() => handleDelete(inspectedRow)}
                  className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Purgar Registro
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setInspectedRow(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cerrar
                </button>
                {isDba && (
                  <button
                    disabled={saving}
                    onClick={handleSave}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}