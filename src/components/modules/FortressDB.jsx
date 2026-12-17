// src/components/modules/FortressDB.jsx
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Database, Table2, Terminal, HardDrive, Layers, Play, Plus,
  RefreshCw, CheckCircle2, AlertTriangle, FolderOpen, FileCode2,
  Search, Trash2, ExternalLink, Copy, Check, History, X, Upload, ArrowRight
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';
import { BackupLogPanel } from './AdminOperaciones';

const API_BASE = `${(import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '')}/api`;

export const FortressDB = () => {
  const {
    clients = [],
    createDbInstance,
    backendConnected
  } = useEwbStore();

  const [selectedContextId, setSelectedContextId] = useState('EMPRESA-CORE');
  const [activeTab, setActiveTab] = useState('explorer');

  const [schemaInfo, setSchemaInfo] = useState({ dbSizeKb: '0', tables: [], queryHistory: [] });
  const [selectedTableName, setSelectedTableName] = useState('Client');
  const [tableRows, setTableRows] = useState([]);
  const [tableSearch, setTableSearch] = useState('');
  const [loadingTable, setLoadingTable] = useState(false);

  const [sqlInput, setSqlInput] = useState('SELECT id, name, rnc, status, monthlyFee, dbEngine FROM Client ORDER BY createdAt DESC;');
  const [queryRows, setQueryRows] = useState([]);
  const [queryStatus, setQueryStatus] = useState({ ok: true, msg: 'Listo para ejecutar consultas reales.', ms: 0 });
  const [runningSql, setRunningSql] = useState(false);

  const [bulkModal, setBulkModal] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState('');

  const [diskFiles, setDiskFiles] = useState({
    backupsDir: 'Servidor/data/backups',
    migrationsDir: 'Servidor/data/migrations',
    backups: [],
    migrations: []
  });
  const [migLang, setMigLang] = useState('SQL');
  const [migName, setMigName] = useState('v2_migracion_cliente');
  const [migSql, setMigSql] = useState(
    'CREATE TABLE IF NOT EXISTS auditoria_verificada (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  cliente TEXT NOT NULL,\n  detalle TEXT NOT NULL,\n  fecha TEXT DEFAULT CURRENT_TIMESTAMP\n);\nINSERT INTO auditoria_verificada (cliente, detalle) VALUES (\'Cliente Activo\', \'Migración verificada\');'
  );

  const [newTableModal, setNewTableModal] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [newTableCols, setNewTableCols] = useState('id:INTEGER:PK, cliente:TEXT, servicio:TEXT, estado:TEXT');

  const [provisionModal, setProvisionModal] = useState(false);
  const [provClient, setProvClient] = useState(clients[0]?.name || 'Banco BHD León');
  const [provEngine, setProvEngine] = useState('PostgreSQL 16.4 HA');
  const [provQuotaGb, setProvQuotaGb] = useState(500);

  const [toast, setToast] = useState(null);
  const [copiedDdl, setCopiedDdl] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const showToast = useCallback((type, text) => {
    if (!mountedRef.current) return;
    setToast({ type, text });
    setTimeout(() => {
      if (mountedRef.current) setToast(null);
    }, 5000);
  }, []);

  const dbContextOptions = useMemo(() => {
    const base = [
      {
        value: 'EMPRESA-CORE',
        label: 'Empresa: Titanium Core (SQLite / Prisma)',
        clientName: 'Titanium Core Master',
        engine: 'SQLite / Prisma ORM',
        engineSlug: 'sqlite_prisma',
        quotaGb: 250,
        usedGb: 18,
        defaultTable: 'Client',
        defaultQuery: 'SELECT id, name, rnc, monthlyFee, dbEngine FROM Client ORDER BY createdAt DESC;',
        host: (import.meta.env.VITE_API_URL || 'localhost:4000').replace(/^https?:\/\//, '')
      }
    ];

    const mappedClients = clients.map((c) => {
      const eng = c.dbEngine || 'SQLite / Prisma Dedicado';
      const lower = eng.toLowerCase();
      const isPg = lower.includes('postgres');
      const isMy = lower.includes('mysql');
      const isMg = lower.includes('mongo');
      return {
        value: `CLI-${c.id}`,
        label: `${c.name} · ${eng.split('(')[0].trim()}`,
        clientName: c.name,
        engine: eng,
        engineSlug: isPg ? 'postgresql' : isMy ? 'mysql' : isMg ? 'mongodb' : 'sqlite',
        quotaGb: isPg ? 1000 : isMy ? 600 : isMg ? 500 : 250,
        usedGb: isPg ? 340 : isMy ? 195 : isMg ? 140 : 25,
        defaultTable: isPg
          ? 'bhd_transacciones_pg'
          : isMy
          ? 'bravo_inventario_mysql'
          : isMg
          ? 'abreu_expedientes_mongo'
          : 'Client',
        defaultQuery: isPg
          ? 'SELECT * FROM bhd_transacciones_pg;'
          : isMy
          ? 'SELECT * FROM bravo_inventario_mysql;'
          : isMg
          ? 'SELECT * FROM abreu_expedientes_mongo;'
          : 'SELECT * FROM Client;',
        host: isPg
          ? 'pg-cluster.titanium.internal:5432'
          : isMy
          ? 'mysql-pos.titanium.internal:3306'
          : isMg
          ? 'mongo-rs.titanium.internal:27017'
          : 'sqlite-dedicado.titanium.internal'
      };
    });

    return [...base, ...mappedClients];
  }, [clients]);

  const currentCtx = useMemo(
    () => dbContextOptions.find((o) => o.value === selectedContextId) || dbContextOptions[0],
    [dbContextOptions, selectedContextId]
  );

  const refreshAllDbData = useCallback(async () => {
    try {
      const [schemaRes, filesRes] = await Promise.all([
        fetch(`${API_BASE}/fortress/schema`).then((r) => r.json()),
        fetch(`${API_BASE}/fortress/files`).then((r) => r.json())
      ]);
      if (!mountedRef.current) return;
      if (schemaRes.ok) setSchemaInfo(schemaRes);
      if (filesRes.ok) setDiskFiles(filesRes);
    } catch {}
  }, []);

  const fetchTableRows = useCallback(async (tblName) => {
    if (!tblName) return;
    setLoadingTable(true);
    try {
      const res = await fetch(`${API_BASE}/fortress/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `SELECT * FROM "${tblName}" LIMIT 100;` })
      }).then((r) => r.json());

      if (!mountedRef.current) return;
      if (res.ok && Array.isArray(res.rows)) {
        setTableRows(res.rows);
      } else {
        setTableRows([]);
      }
    } catch {
      if (mountedRef.current) setTableRows([]);
    } finally {
      if (mountedRef.current) setLoadingTable(false);
    }
  }, []);

  useEffect(() => {
    refreshAllDbData();
  }, [refreshAllDbData]);

  useEffect(() => {
    fetchTableRows(selectedTableName);
  }, [selectedTableName, fetchTableRows]);

  const handleContextChange = (val) => {
    setSelectedContextId(val);
    const found = dbContextOptions.find((o) => o.value === val);
    if (found) {
      setSelectedTableName(found.defaultTable);
      setSqlInput(found.defaultQuery);
      setMigLang(
        found.engineSlug === 'postgresql'
          ? 'POSTGRES'
          : found.engineSlug === 'mysql'
          ? 'MYSQL'
          : found.engineSlug === 'mongodb'
          ? 'MONGO'
          : 'SQL'
      );
    }
  };

  const activeTableMeta = useMemo(
    () => schemaInfo.tables.find((t) => t.name === selectedTableName) || schemaInfo.tables[0],
    [schemaInfo.tables, selectedTableName]
  );

  const handleOpenPrismaStudio = async () => {
    const studioUrl = 'http://localhost:5555';
    showToast('ok', 'Conectando con Prisma Studio en http://localhost:5555...');
    try {
      const res = await fetch(`${API_BASE}/fortress/prisma-studio`, { method: 'POST' }).then((r) => r.json());
      if (res.ok) {
        window.open(res.url || studioUrl, '_blank', 'noopener,noreferrer');
        showToast('ok', 'Prisma Studio abierto en http://localhost:5555');
        return;
      }
    } catch {
      // Si el backend :4000 no responde, intentamos conectar directo al puerto :5555
    }

    try {
      await fetch(studioUrl, { mode: 'no-cors' });
      window.open(studioUrl, '_blank', 'noopener,noreferrer');
      showToast('ok', 'Prisma Studio abierto en http://localhost:5555');
    } catch {
      showToast(
        'err',
        'Prisma Studio está apagado. Ejecuta en tu terminal: npm run dev:all'
      );
    }
  };

  const handleRunSql = async (customSql) => {
    const q = typeof customSql === 'string' ? customSql : sqlInput;
    if (!q.trim()) return;
    setRunningSql(true);
    try {
      const res = await fetch(`${API_BASE}/fortress/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          database: currentCtx.clientName,
          engine: currentCtx.engine
        })
      }).then((r) => r.json());

      if (res.ok) {
        setQueryRows(Array.isArray(res.rows) ? res.rows : []);
        setQueryStatus({ ok: true, msg: res.message, ms: res.executionMs || 4 });
        showToast('ok', res.message);
        await refreshAllDbData();
        await fetchTableRows(selectedTableName);
      } else {
        setQueryStatus({ ok: false, msg: res.error, ms: res.executionMs || 0 });
        showToast('err', 'Error SQL: ' + res.error);
      }
    } catch (err) {
      showToast('err', err.message);
    } finally {
      setRunningSql(false);
    }
  };

  const openBulkInsertModal = () => {
    const nonPkCols = (activeTableMeta?.columns || []).filter((c) => !c.pk && c.name !== 'createdAt' && c.name !== 'updatedAt');
    const header = nonPkCols.map((c) => c.name).join(',');
    const sample1 = nonPkCols
      .map((c) => (c.type.toUpperCase().includes('REAL') || c.type.toUpperCase().includes('INT') ? '1500' : `'Dato_${c.name}_1'`))
      .join(',');
    const sample2 = nonPkCols
      .map((c) => (c.type.toUpperCase().includes('REAL') || c.type.toUpperCase().includes('INT') ? '2800' : `'Dato_${c.name}_2'`))
      .join(',');
    setBulkCsvText(`${header}\n${sample1}\n${sample2}`);
    setBulkModal(true);
  };

  const handleExecuteBulkCsv = async (e) => {
    e.preventDefault();
    const lines = bulkCsvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast('err', 'Debes incluir la cabecera de columnas y al menos 1 fila de datos.');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim());
    const statements = lines.slice(1).map((rowLine) => {
      const vals = rowLine.split(',').map((v) => {
        const clean = v.trim();
        if (/^-?\d+(\.\d+)?$/.test(clean)) return clean;
        if (clean.startsWith("'") && clean.endsWith("'")) return clean;
        return `'${clean.replace(/'/g, "''")}'`;
      });
      return `INSERT INTO "${selectedTableName}" (${headers.map((h) => `"${h}"`).join(', ')}) VALUES (${vals.join(', ')});`;
    });

    await handleRunSql(statements.join('\n'));
    setBulkModal(false);
  };

  const handleExportTableToMigration = () => {
    const ddl = `CREATE TABLE IF NOT EXISTS "${selectedTableName}" (\n${(activeTableMeta?.columns || [])
      .map((c) => `  "${c.name}" ${c.type}${c.pk ? ' PRIMARY KEY' : ''}`)
      .join(',\n')}\n);`;
    const inserts = tableRows
      .slice(0, 25)
      .map((r) => {
        const cols = Object.keys(r);
        const vals = cols.map((k) => (r[k] === null ? 'NULL' : typeof r[k] === 'number' ? r[k] : `'${String(r[k]).replace(/'/g, "''")}'`));
        return `INSERT OR IGNORE INTO "${selectedTableName}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${vals.join(', ')});`;
      })
      .join('\n');

    setMigName(`mig_${selectedTableName}_a_${currentCtx.clientName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
    setMigSql(`${ddl}\n\n${inserts}`);
    setActiveTab('backups');
    showToast('ok', `Script de migración generado desde "${selectedTableName}" hacia ${currentCtx.clientName}.`);
  };

  const handleBackupClientMotor = async () => {
    try {
      const res = await fetch(`${API_BASE}/fortress/backups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: currentCtx.clientName,
          engine: currentCtx.engine,
          type: `Snapshot Completo (${currentCtx.engine})`
        })
      }).then((r) => r.json());

      if (res.ok) {
        await refreshAllDbData();
        showToast('ok', `Backup guardado en disco [${currentCtx.engine}]: ${res.fileName}`);
      }
    } catch (err) {
      showToast('err', err.message);
    }
  };

  const applyMigrationTemplate = (lang) => {
    setMigLang(lang);
    const clientSlug = currentCtx.clientName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 14);
    if (lang === 'POSTGRES') {
      setMigName(`pg16_esquema_${clientSlug}`);
      setMigSql(
        `-- Migración PostgreSQL 16 para ${currentCtx.clientName}\nCREATE TABLE IF NOT EXISTS pg_${clientSlug}_audit (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  tx_uuid TEXT NOT NULL,\n  monto REAL NOT NULL,\n  creado_en TEXT DEFAULT CURRENT_TIMESTAMP\n);\nINSERT INTO pg_${clientSlug}_audit (tx_uuid, monto) VALUES ('PG-UUID-001', 250000.00);`
      );
    } else if (lang === 'MYSQL') {
      setMigName(`mysql8_pos_${clientSlug}`);
      setMigSql(
        `-- Migración MySQL 8.0 para ${currentCtx.clientName}\nCREATE TABLE IF NOT EXISTS my_${clientSlug}_pos (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  terminal_id TEXT NOT NULL,\n  total_lote REAL NOT NULL\n);\nINSERT INTO my_${clientSlug}_pos (terminal_id, total_lote) VALUES ('POS-TERM-09', 98450.50);`
      );
    } else if (lang === 'MONGO') {
      setMigName(`mongo7_coleccion_${clientSlug}`);
      setMigSql(
        `-- Script Colección Documental MongoDB 7.0 (${currentCtx.clientName})\nCREATE TABLE IF NOT EXISTS mg_${clientSlug}_docs (\n  _id INTEGER PRIMARY KEY AUTOINCREMENT,\n  document_json TEXT NOT NULL,\n  coleccion TEXT DEFAULT 'expedientes_v2'\n);\nINSERT INTO mg_${clientSlug}_docs (document_json) VALUES ('{"cliente":"${currentCtx.clientName}","cifrado":"CSFLE-AES256","activo":true}');`
      );
    } else {
      setMigName(`sql_core_${clientSlug}`);
      setMigSql(
        `CREATE TABLE IF NOT EXISTS sql_${clientSlug}_control (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  modulo TEXT NOT NULL,\n  estado TEXT DEFAULT 'ACTIVO'\n);\nINSERT INTO sql_${clientSlug}_control (modulo) VALUES ('Fortress DB Verificado');`
      );
    }
  };

  const handleMigrationSubmit = async (e) => {
    e.preventDefault();
    if (!migName.trim() || !migSql.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/fortress/migrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: migName.trim(),
          sourceDb: currentCtx.clientName,
          targetDb: `${currentCtx.engine} (${migLang})`,
          sqlScript: migSql
        })
      }).then((r) => r.json());

      if (res.ok) {
        await refreshAllDbData();
        await fetchTableRows(selectedTableName);
        showToast('ok', `Script ejecutado y guardado en disco: ${res.fileName}`);
      } else {
        showToast('err', res.error || 'Error al ejecutar migración');
      }
    } catch (err) {
      showToast('err', err.message);
    }
  };

  const handleCreateRealTable = async (e) => {
    e.preventDefault();
    const cleanName = newTableName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanName) return;
    const colsSql = newTableCols
      .split(',')
      .map((part) => {
        const [cName, cType, flag] = part.trim().split(':');
        if (!cName) return null;
        return (flag || '').toUpperCase() === 'PK'
          ? `${cName.trim()} INTEGER PRIMARY KEY AUTOINCREMENT`
          : `${cName.trim()} ${(cType || 'TEXT').trim()}`;
      })
      .filter(Boolean)
      .join(', ');

    await handleRunSql(`CREATE TABLE IF NOT EXISTS "${cleanName}" (${colsSql});`);
    setNewTableModal(false);
    setNewTableName('');
    setSelectedTableName(cleanName);
  };

  const handleDeleteRow = async (row) => {
    const pkCol = activeTableMeta?.columns.find((c) => c.pk)?.name || Object.keys(row)[0];
    const pkVal = row[pkCol];
    const valStr = typeof pkVal === 'number' ? pkVal : `'${String(pkVal).replace(/'/g, "''")}'`;
    await handleRunSql(`DELETE FROM "${selectedTableName}" WHERE "${pkCol}" = ${valStr};`);
  };

  const generatedDdl = useMemo(() => {
    return schemaInfo.tables
      .map((t) => {
        const cols = t.columns.map((c) => `  ${c.name} ${c.type}${c.pk ? ' PRIMARY KEY' : ''}`).join(',\n');
        return `-- Tabla: ${t.name} | Registros: ${t.rowCount} | Espacio: ~${t.estimatedKb} KB\nCREATE TABLE IF NOT EXISTS ${t.name} (\n${cols}\n);`;
      })
      .join('\n\n');
  }, [schemaInfo.tables]);

  const tableColumns = useMemo(
    () => (tableRows.length > 0 ? Object.keys(tableRows[0]) : activeTableMeta?.columns.map((c) => c.name) || []),
    [tableRows, activeTableMeta]
  );
  const queryColumns = useMemo(() => (queryRows.length > 0 ? Object.keys(queryRows[0]) : []), [queryRows]);
  const usedPct = Math.min(98, Math.round((currentCtx.usedGb / currentCtx.quotaGb) * 100));

  const clientBackupsCount = useMemo(() => {
    const slug = currentCtx.clientName.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return diskFiles.backups.filter((b) => b.name.toLowerCase().includes(slug)).length;
  }, [diskFiles.backups, currentCtx.clientName]);

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 overflow-hidden text-xs">
      <BackupLogPanel />
      {/* HEADER SUPERIOR FIJO */}
      <div className="bg-slate-900/95 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-3 shrink-0 min-h-[64px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4 text-purple-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold text-white whitespace-nowrap">Fortress DB Studio</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 truncate max-w-[190px]">
                {backendConnected ? '● Activo' : '● Local'} · {currentCtx.engine.split('(')[0].trim()}
              </span>
              <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap">
                {currentCtx.usedGb}/{currentCtx.quotaGb} GB ({usedPct}%)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono truncate">{currentCtx.host}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="w-64 lg:w-72">
            <TitaniumSelect value={selectedContextId} onChange={handleContextChange} options={dbContextOptions} />
          </div>

          <button
            type="button"
            onClick={handleOpenPrismaStudio}
            className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Prisma Studio (:5555)</span>
          </button>

          <button
            type="button"
            onClick={() => setProvisionModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Motor</span>
          </button>

          <button
            type="button"
            onClick={handleBackupClientMotor}
            className="px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold flex items-center gap-1.5 shadow whitespace-nowrap"
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Backup</span>
          </button>
        </div>
      </div>

      {/* PESTAÑAS DE TRABAJO */}
      <div className="bg-slate-900/60 border-b border-slate-800 px-4 py-2 flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'explorer', label: 'Datos & Inyección Masiva', icon: Table2 },
            { id: 'query', label: `Consola SQL & Historial (${schemaInfo.queryHistory?.length || 0})`, icon: Terminal },
            { id: 'er', label: 'Diagrama ER Visual & DDL', icon: Layers },
            { id: 'backups', label: `Backups & Migraciones (${diskFiles.backups.length + diskFiles.migrations.length})`, icon: FolderOpen }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            refreshAllDbData();
            fetchTableRows(selectedTableName);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px] flex items-center gap-1 whitespace-nowrap"
        >
          <RefreshCw className="w-3 h-3" /> Refrescar
        </button>
      </div>

      {toast && (
        <div
          className={`mx-4 mt-2.5 p-2.5 rounded-xl border flex items-center justify-between shrink-0 ${
            toast.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2 font-mono text-[11px]">
            {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* CUERPO PRINCIPAL */}
      <div className="flex-1 flex overflow-hidden">
        <aside className="w-60 bg-slate-900/50 border-r border-slate-800 p-3.5 flex flex-col justify-between overflow-y-auto shrink-0">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                Tablas ({schemaInfo.tables.length})
              </span>
              <button
                type="button"
                onClick={() => setNewTableModal(true)}
                className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold text-[10px]"
              >
                + Tabla
              </button>
            </div>

            <div className="space-y-1">
              {schemaInfo.tables.map((tbl) => (
                <button
                  key={tbl.name}
                  type="button"
                  onClick={() => {
                    setSelectedTableName(tbl.name);
                    setActiveTab('explorer');
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-left transition flex items-center justify-between ${
                    tbl.name === selectedTableName
                      ? 'bg-sky-500/15 border border-sky-500/40 text-white'
                      : 'hover:bg-slate-800/60 text-slate-300 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-mono font-bold block truncate">{tbl.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {tbl.columns.length} cols · {tbl.estimatedKb} KB
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-950 text-sky-400 font-mono text-[10px] font-bold">
                    {tbl.rowCount}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-[11px] mt-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-mono uppercase text-purple-400 font-bold">Plan & Backups</span>
              <span className="text-[10px] font-mono text-emerald-400">{clientBackupsCount} backups</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400" style={{ width: `${usedPct}%` }} />
            </div>
            <div className="flex justify-between font-mono text-[10px]">
              <span className="text-slate-400">Usado: {currentCtx.usedGb} GB</span>
              <span className="text-emerald-400">Libre: {currentCtx.quotaGb - currentCtx.usedGb} GB</span>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-4 lg:p-5 overflow-y-auto space-y-4">
          {activeTab === 'explorer' && (
            <div className="space-y-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-white font-mono">
                    {selectedTableName} <span className="text-sky-400 text-xs">({tableRows.length} filas)</span>
                  </h2>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {activeTableMeta?.columns.map((c) => (
                      <span key={c.name} className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[10px] text-slate-300">
                        {c.pk && <strong className="text-amber-400 mr-1">[PK]</strong>}
                        {c.name}: <span className="text-slate-500">{c.type}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Buscar fila..."
                      className="bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-white w-44"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openBulkInsertModal}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Inyección Masiva (CSV)
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTableToMigration}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-1"
                  >
                    <ArrowRight className="w-3.5 h-3.5" /> Migrar a {currentCtx.clientName.split(' ')[0]}
                  </button>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-x-auto">
                {loadingTable ? (
                  <div className="p-8 text-center text-slate-400 font-mono">Cargando datos reales...</div>
                ) : tableRows.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    Tabla vacía. Usa <strong>Inyección Masiva (CSV)</strong> o la <strong>Consola SQL</strong>.
                  </div>
                ) : (
                  <table className="w-full text-left font-mono text-[11px]">
                    <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <tr>
                        {tableColumns.map((col) => (
                          <th key={col} className="p-3 whitespace-nowrap">{col}</th>
                        ))}
                        <th className="p-3 text-right">Eliminar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {tableRows
                        .filter((r) => !tableSearch.trim() || JSON.stringify(r).toLowerCase().includes(tableSearch.toLowerCase()))
                        .map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40">
                            {tableColumns.map((col) => (
                              <td key={col} className="p-3 text-slate-200 max-w-xs truncate">{String(row[col] ?? 'NULL')}</td>
                            ))}
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(row)}
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/30"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'query' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">Editor SQL · {currentCtx.clientName}</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSqlInput(currentCtx.defaultQuery)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 font-mono text-[10px]"
                      >
                        SELECT Cliente
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSqlInput(
                            "CREATE TABLE IF NOT EXISTS tabla_prueba_auditoria (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  evento TEXT,\n  ip TEXT\n);\nINSERT INTO tabla_prueba_auditoria (evento, ip) VALUES ('Acceso Auditado', '10.80.10.25');"
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-emerald-300 font-mono text-[10px]"
                      >
                        CREATE + INSERT
                      </button>
                      <button
                        type="button"
                        onClick={() => setSqlInput('DROP TABLE IF EXISTS tabla_prueba_auditoria;')}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-300 font-mono text-[10px]"
                      >
                        DROP TABLE
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={6}
                    value={sqlInput}
                    onChange={(e) => setSqlInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 font-mono text-xs text-emerald-300 focus:outline-none focus:border-emerald-500"
                  />

                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-[11px] ${queryStatus.ok ? 'text-sky-300' : 'text-rose-400'}`}>
                      {queryStatus.msg} ({queryStatus.ms} ms)
                    </span>
                    <button
                      type="button"
                      disabled={runningSql}
                      onClick={() => handleRunSql()}
                      className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" /> {runningSql ? 'Ejecutando...' : 'Ejecutar Query'}
                    </button>
                  </div>
                </div>

                {queryColumns.length > 0 && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <tr>
                          {queryColumns.map((c) => (
                            <th key={c} className="p-3">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {queryRows.map((r, i) => (
                          <tr key={i}>
                            {queryColumns.map((c) => (
                              <td key={c} className="p-3 text-slate-200">{String(r[c] ?? 'NULL')}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2">
                  <History className="w-4 h-4 text-purple-400" />
                  <h3 className="font-bold text-white text-xs">Queries Ejecutados (Clic para editar)</h3>
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {(schemaInfo.queryHistory || []).length === 0 ? (
                    <p className="text-slate-500 text-center py-4">Aún no hay queries en el historial.</p>
                  ) : (
                    schemaInfo.queryHistory.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSqlInput(item.query)}
                        className="w-full text-left bg-slate-950 hover:bg-slate-800/70 border border-slate-800 rounded-xl p-2.5 space-y-1 transition"
                      >
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-purple-300 font-bold">{item.database}</span>
                          <span className="text-emerald-400">{item.executionMs} ms</span>
                        </div>
                        <pre className="font-mono text-[10px] text-slate-300 truncate">{item.query}</pre>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'er' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
              <div
                className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col overflow-hidden relative"
                style={{ backgroundImage: 'radial-gradient(#1e293b 1px, transparent 1px)', backgroundSize: '18px 18px' }}
              >
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <div>
                    <h3 className="font-extrabold text-white text-sm">Diagrama Entidad-Relación (ER) · {currentCtx.clientName}</h3>
                    <span className="text-[11px] text-slate-400 font-mono">Nodos relacionales · Motor: {currentCtx.engine}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[10px]">
                    {schemaInfo.tables.length} Entidades Activas
                  </span>
                </div>

                <div className="flex-1 overflow-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {schemaInfo.tables.map((t, idx) => (
                      <div
                        key={t.name}
                        onClick={() => {
                          setSelectedTableName(t.name);
                          setActiveTab('explorer');
                        }}
                        className="cursor-pointer bg-slate-900/95 hover:border-sky-500/60 border border-slate-700/80 rounded-xl shadow-lg overflow-hidden transition flex flex-col"
                      >
                        <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex items-center justify-between">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                            <strong className="font-mono text-sky-400 text-[11px] truncate">{t.name}</strong>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{t.rowCount} filas</span>
                        </div>

                        <div className="p-2.5 space-y-1 font-mono text-[10px] flex-1">
                          {t.columns.slice(0, 6).map((c) => (
                            <div key={c.name} className="flex items-center justify-between border-b border-slate-800/40 pb-0.5 last:border-none">
                              <span className="truncate text-slate-200">
                                {c.pk ? <strong className="text-amber-400 mr-1">PK</strong> : <span className="text-slate-600 mr-1">·</span>}
                                {c.name}
                              </span>
                              <span className="text-slate-500 text-[9px] ml-2">{c.type}</span>
                            </div>
                          ))}
                          {t.columns.length > 6 && (
                            <div className="text-[9px] text-sky-400 pt-0.5">+{t.columns.length - 6} columnas más...</div>
                          )}
                        </div>

                        <div className="bg-slate-950/70 px-3 py-1 border-t border-slate-800/80 flex justify-between text-[9px] font-mono text-slate-400">
                          <span>REL-{idx + 1} → CORE</span>
                          <span>{t.estimatedKb} KB</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-2.5 shrink-0">
                  <span className="font-bold text-white text-xs">Script DDL ({currentCtx.engine.split('(')[0].trim()})</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedDdl);
                      setCopiedDdl(true);
                      setTimeout(() => setCopiedDdl(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold flex items-center gap-1"
                  >
                    {copiedDdl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedDdl ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[10px] text-emerald-300 overflow-auto">
                  {generatedDdl}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'backups' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="font-bold text-white text-sm">Backups Físicos por Motor</h3>
                    <span className="text-[10px] font-mono text-purple-300">{diskFiles.backupsDir}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleBackupClientMotor}
                    className="px-3 py-1.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold"
                  >
                    + Backup {currentCtx.clientName.split(' ')[0]}
                  </button>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {diskFiles.backups.length === 0 ? (
                    <p className="text-slate-500 text-center py-6">Aún no hay backups guardados en disco.</p>
                  ) : (
                    diskFiles.backups.map((b, i) => (
                      <div key={i} className="bg-slate-950 border border-purple-500/20 rounded-xl p-3">
                        <div className="flex justify-between">
                          <strong className="font-mono text-purple-300">{b.name}</strong>
                          <span className="text-emerald-400 font-mono text-[10px]">{b.sizeKb} KB</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 block truncate mt-1">{b.fullPath}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="font-bold text-white text-sm">Scripts & Migraciones ({currentCtx.clientName})</h3>
                    <span className="text-[10px] font-mono text-amber-300">{diskFiles.migrationsDir}</span>
                  </div>
                  <div className="flex gap-1">
                    {['SQL', 'POSTGRES', 'MYSQL', 'MONGO'].map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => applyMigrationTemplate(lang)}
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          migLang === lang ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleMigrationSubmit} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={migName}
                      onChange={(e) => setMigName(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white font-mono"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center gap-1"
                    >
                      <FileCode2 className="w-3.5 h-3.5" /> Ejecutar & Guardar
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={migSql}
                    onChange={(e) => setMigSql(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-mono text-[11px] text-amber-300"
                  />
                </form>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {diskFiles.migrations.map((m, i) => (
                    <div key={i} className="bg-slate-950 border border-amber-500/20 rounded-xl p-2.5">
                      <div className="flex justify-between">
                        <strong className="font-mono text-amber-300">{m.name}</strong>
                        <span className="text-emerald-400 font-mono text-[10px]">{m.sizeKb} KB</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 block truncate">{m.fullPath}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {bulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleExecuteBulkCsv} className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">Inyección Masiva (CSV / Excel) en "{selectedTableName}"</h3>
                <span className="text-[11px] text-slate-400">Primera línea: columnas. Siguientes líneas: registros separados por coma.</span>
              </div>
              <button type="button" onClick={() => setBulkModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <textarea
              rows={7}
              value={bulkCsvText}
              onChange={(e) => setBulkCsvText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-300"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBulkModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">
                Inyectar Registros en Base de Datos
              </button>
            </div>
          </form>
        </div>
      )}

      {newTableModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateRealTable} className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-extrabold text-white">Crear Tabla Real en {currentCtx.clientName}</h3>
              <button type="button" onClick={() => setNewTableModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="Nombre de tabla (ej. auditoria_red_cliente)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
            <input
              type="text"
              value={newTableCols}
              onChange={(e) => setNewTableCols(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-emerald-300 font-mono"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNewTableModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">
                Crear Tabla
              </button>
            </div>
          </form>
        </div>
      )}

      {provisionModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await createDbInstance({
                client: provClient,
                engine: provEngine,
                host: `docker://${provEngine.toLowerCase().split(' ')[0]} (${provQuotaGb} GB)`
              });
              setProvisionModal(false);
              await refreshAllDbData();
              showToast('ok', `Motor ${provEngine} (${provQuotaGb} GB) asignado a ${provClient}.`);
            }}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-extrabold text-white">Asignar Motor de Base de Datos a Cliente</h3>
              <button type="button" onClick={() => setProvisionModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <TitaniumSelect
              value={provClient}
              onChange={setProvClient}
              options={clients.map((c) => ({ value: c.name, label: c.name }))}
            />
            <TitaniumSelect
              value={provEngine}
              onChange={setProvEngine}
              options={[
                { value: 'PostgreSQL 16.4 HA', label: 'PostgreSQL 16.4 HA' },
                { value: 'MySQL 8.0 Cluster', label: 'MySQL 8.0 Cluster' },
                { value: 'MongoDB 7.0 ReplicaSet', label: 'MongoDB 7.0 ReplicaSet' },
                { value: 'SQLite / Prisma Dedicado', label: 'SQLite / Prisma Dedicado' }
              ]}
            />
            <input
              type="number"
              value={provQuotaGb}
              onChange={(e) => setProvQuotaGb(e.target.value)}
              placeholder="Espacio asignado en GB"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setProvisionModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">
                Asignar Motor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default FortressDB;