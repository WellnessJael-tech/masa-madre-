// src/components/modules/ClientTopology.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ChevronLeft, Router, Server, Monitor, Shield,
  Database, AlertTriangle, CheckCircle2, Lock,
  Download, Activity, Terminal, Save, History,
  RotateCcw, Plus, FileCheck2, ShieldAlert
} from 'lucide-react';
import { useEwbStore } from '../../context/EwbStoreContext';

export default function ClientTopology({ clientName, onBack }) {
  const {
    fetchClientTopology,
    saveClientTopology,
    backupClientTopology,
    restoreClientTopology,
  } = useEwbStore();

  const [topology, setTopology] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [planDraft, setPlanDraft] = useState('');
  const [backupLabel, setBackupLabel] = useState('');
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [newNodeIp, setNewNodeIp] = useState('');
  const [newNodeVlan, setNewNodeVlan] = useState('VLAN-30-APP');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const clientKey = String(clientName || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const loadTopology = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchClientTopology(clientKey, clientName);
      setTopology(res.topology);
      setSnapshots(res.snapshots || []);
      setPlanDraft(res.topology?.architecturePlan || '');
      if (res.topology?.nodes?.length && !selectedNodeId) {
        setSelectedNodeId(res.topology.nodes[0].id);
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [clientKey, clientName, fetchClientTopology, selectedNodeId]);

  useEffect(() => {
    loadTopology();
  }, [loadTopology]);

  const nodes = topology?.nodes || [];
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0] || null;

  const getStatusColor = (status) => {
    const st = String(status || '').toUpperCase();
    if (st === 'ONLINE' || st === 'ARMED') {
      return 'border-emerald-500 text-emerald-400 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.18)]';
    }
    if (st === 'WARNING' || st === 'DEGRADED') {
      return 'border-amber-500 text-amber-400 bg-amber-500/10';
    }
    return 'border-rose-500 text-rose-400 bg-rose-500/10 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse';
  };

  const handleSavePlanAndNodes = async (updatedNodes = nodes, customStability) => {
    setBusyAction(true);
    try {
      const res = await saveClientTopology(clientKey, {
        clientName,
        architecturePlan: planDraft,
        nodes: updatedNodes,
        stabilityStatus: customStability || topology?.stabilityStatus || 'ESTABLE',
      });
      setTopology(res.topology);
      setSnapshots(res.snapshots || []);
      setFeedback({
        type: 'ok',
        text: 'Planteamiento de topología guardado en Servidor/data/topologies/.',
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddNode = async (e) => {
    e.preventDefault();
    if (!newNodeLabel.trim() || !newNodeIp.trim()) return;
    const newNode = {
      id: `NODE-${String(nodes.length + 1).padStart(2, '0')}`,
      label: newNodeLabel.trim(),
      ip: newNodeIp.trim(),
      vlan: newNodeVlan.trim() || 'VLAN-30-APP',
      status: 'ONLINE',
      latencyMs: 2,
    };
    const updated = [...nodes, newNode];
    setNewNodeLabel('');
    setNewNodeIp('');
    setSelectedNodeId(newNode.id);
    await handleSavePlanAndNodes(updated);
  };

  const handleToggleNodeIsolation = async (nodeId) => {
    const updated = nodes.map((n) => {
      if (n.id !== nodeId) return n;
      const nextStatus = n.status === 'ISOLATED' ? 'ONLINE' : 'ISOLATED';
      return { ...n, status: nextStatus };
    });
    const hasIsolated = updated.some((n) => n.status === 'ISOLATED');
    await handleSavePlanAndNodes(updated, hasIsolated ? 'DEGRADADA_EN_CUARENTENA' : 'ESTABLE');
  };

  const handleSimulateOutage = async () => {
    const degradedNodes = nodes.map((n, idx) =>
      idx === 0 || idx === 2 ? { ...n, status: 'COMPROMISED', latencyMs: 420 } : n
    );
    await handleSavePlanAndNodes(degradedNodes, 'CRITICA_INESTABLE');
    setFeedback({
      type: 'err',
      text: 'Falla crítica simulada en nodos core. Usa un Golden Config Backup a la derecha para restablecer la estabilidad en segundos.',
    });
  };

  const handleCreateGoldenBackup = async (e) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      const res = await backupClientTopology(
        clientKey,
        backupLabel.trim() || `Golden Config · ${new Date().toLocaleTimeString()}`
      );
      setSnapshots(res.snapshots || []);
      setBackupLabel('');
      setFeedback({
        type: 'ok',
        text: `Backup ${res.snapshot.snapId} guardado en disco con firma SHA-256: ${res.snapshot.sha256.slice(0, 16)}...`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRestoreSnapshot = async (snapId) => {
    setBusyAction(true);
    try {
      const res = await restoreClientTopology(clientKey, snapId);
      setTopology(res.topology);
      setPlanDraft(res.topology.architecturePlan || '');
      setSnapshots(res.snapshots || []);
      setFeedback({
        type: 'ok',
        text: `Estabilidad de red restablecida en segundos desde ${snapId} (SHA-256 verificado y auditado en Sentinel).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownloadJsonFile = () => {
    if (!topology) return;
    const blob = new Blob([JSON.stringify({ topology, snapshots }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `golden_config_${clientKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !topology) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-400 text-xs font-mono">
        Cargando topología y snapshots Golden Config de {clientName}...
      </div>
    );
  }

  const isStable = topology?.stabilityStatus === 'ESTABLE';

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full gap-4 p-4 overflow-y-auto bg-slate-950 text-xs">
      {/* COLUMNA IZQUIERDA: MAPA, PLANTEAMIENTO Y NODOS */}
      <div className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex flex-wrap justify-between items-center gap-3 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300"
            >
              <ChevronLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-white">Topología: {clientName}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    isStable
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse'
                  }`}
                >
                  {topology?.stabilityStatus || 'ESTABLE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                Archivo: Servidor/data/topologies/{clientKey}/current_topology.json
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={handleSimulateOutage}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold flex items-center gap-1.5"
            >
              <AlertTriangle size={14} /> Simular Caída de Red
            </button>
            <button
              type="button"
              onClick={handleDownloadJsonFile}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5"
            >
              <Download size={14} /> Exportar Config
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-4 mt-3 p-3 rounded-xl border flex items-center justify-between gap-2 ${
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
              ×
            </button>
          </div>
        )}

        {/* Planteamiento Arquitectónico Editable */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/40 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Planteamiento Arquitectónico & Políticas de Enrutamiento
            </label>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleSavePlanAndNodes()}
              className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1"
            >
              <Save size={13} /> Guardar Planteamiento
            </button>
          </div>
          <textarea
            rows={2}
            value={planDraft}
            onChange={(e) => setPlanDraft(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-200 focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* Grid de Nodos de la Topología */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {nodes.map((node, idx) => {
              const isSelected = selectedNode?.id === node.id;
              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all space-y-2 ${getStatusColor(
                    node.status
                  )} ${isSelected ? 'ring-2 ring-sky-400/70' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    {idx === 0 ? (
                      <Router size={22} />
                    ) : idx === 1 ? (
                      <Shield size={22} />
                    ) : idx === 2 ? (
                      <Database size={22} />
                    ) : (
                      <Server size={22} />
                    )}
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800">
                      {node.status}
                    </span>
                  </div>
                  <div>
                    <div className="font-extrabold text-white text-xs truncate">{node.label}</div>
                    <div className="font-mono text-[11px] opacity-90">{node.ip}</div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-white/10">
                    <span>{node.vlan}</span>
                    <span>{node.latencyMs ?? 2} ms</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Agregar Nuevo Nodo al Planteamiento */}
          <form
            onSubmit={handleAddNode}
            className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input
              type="text"
              value={newNodeLabel}
              onChange={(e) => setNewNodeLabel(e.target.value)}
              placeholder="Nuevo nodo (ej. Switch-Sucursal-02)"
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
            />
            <input
              type="text"
              value={newNodeIp}
              onChange={(e) => setNewNodeIp(e.target.value)}
              placeholder="IP (ej. 10.10.30.1)"
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
            <input
              type="text"
              value={newNodeVlan}
              onChange={(e) => setNewNodeVlan(e.target.value)}
              placeholder="VLAN"
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 text-sky-300 font-bold flex items-center justify-center gap-1"
            >
              <Plus size={14} /> Añadir Nodo
            </button>
          </form>
        </div>

        {/* Mini Consola CLI */}
        <div className="h-28 bg-black border-t border-slate-800 p-3 flex flex-col font-mono text-[11px] shrink-0">
          <div className="text-slate-500 flex items-center gap-2 mb-1">
            <Terminal size={12} /> Titanium NetOps Golden-Config Engine
          </div>
          <div className="text-emerald-400 overflow-y-auto space-y-0.5">
            {selectedNode && (
              <>
                <p>
                  $ inspect {selectedNode.id} ({selectedNode.ip}) --vlan {selectedNode.vlan}
                </p>
                <p className="text-slate-300">
                  Estado: {selectedNode.status} | Latencia: {selectedNode.latencyMs ?? 2} ms | Snapshots disponibles: {snapshots.length}
                </p>
              </>
            )}
            {topology?.restoredFrom && (
              <p className="text-sky-400">
                [DR-OK] Última recuperación ejecutada desde {topology.restoredFrom} ({topology.restoredAt})
              </p>
            )}
          </div>
        </div>
      </div>

      {/* COLUMNA DERECHA: INSPECTOR DE NODO + GOLDEN CONFIG BACKUPS (DISASTER RECOVERY) */}
      <div className="w-full lg:w-96 flex flex-col gap-4 shrink-0">
        {/* Inspector del Nodo Seleccionado */}
        {selectedNode && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Activity size={15} className="text-sky-400" /> Inspector de Nodo
              </h3>
              <span className="font-mono text-[10px] text-sky-400">{selectedNode.id}</span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Equipo:</span>
                <strong className="text-white">{selectedNode.label}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Dirección IP:</span>
                <span className="font-mono text-sky-300">{selectedNode.ip}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Segmento VLAN:</span>
                <span className="font-mono text-slate-200">{selectedNode.vlan}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={busyAction}
              onClick={() => handleToggleNodeIsolation(selectedNode.id)}
              className={`w-full py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 transition ${
                selectedNode.status === 'ISOLATED'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              <Lock size={14} />
              <span>
                {selectedNode.status === 'ISOLATED'
                  ? 'Reincorporar Nodo a Producción'
                  : 'Aislar Nodo en Cuarentena'}
              </span>
            </button>
          </div>
        )}

        {/* GOLDEN CONFIG BACKUPS & 1-CLICK DISASTER RECOVERY */}
        <div className="flex-1 bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 flex flex-col justify-between space-y-3 overflow-hidden">
          <div className="space-y-3 overflow-y-auto pr-1">
            <div className="border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-1.5 text-emerald-400 font-extrabold text-xs">
                <FileCheck2 size={16} />
                <span>Golden Config Backups (SHA-256)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Archivos certificados en disco para restablecer la red en segundos.
              </p>
            </div>

            {/* Crear Nuevo Backup Certificado */}
            <form onSubmit={handleCreateGoldenBackup} className="flex gap-1.5">
              <input
                type="text"
                value={backupLabel}
                onChange={(e) => setBackupLabel(e.target.value)}
                placeholder="Etiqueta del backup (ej. Pre-Migración BGP)"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white"
              />
              <button
                type="submit"
                disabled={busyAction}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold shrink-0"
              >
                + Backup
              </button>
            </form>

            {/* Lista de Snapshots en Disco */}
            <div className="space-y-2">
              {snapshots.length === 0 ? (
                <p className="text-slate-500 text-center py-4">Sin snapshots guardados aún.</p>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.snapId}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-white text-[11px] truncate">{snap.label}</strong>
                      <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                        {snap.nodeCount} nodos
                      </span>
                    </div>

                    <div className="font-mono text-[10px] text-slate-500 truncate">
                      SHA-256: {snap.sha256}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <History size={11} />
                        {new Date(snap.createdAt).toLocaleString()}
                      </span>

                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleRestoreSnapshot(snap.snapId)}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500 hover:text-slate-950 border border-sky-500/40 text-sky-300 font-extrabold text-[10px] flex items-center gap-1 transition"
                      >
                        <RotateCcw size={11} /> Restaurar Ahora
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-500 flex items-center gap-1.5">
            <ShieldAlert size={13} className="text-amber-400 shrink-0" />
            <span>Cada restauración verifica firma SHA-256 y queda auditada en Sentinel SOC.</span>
          </div>
        </div>
      </div>
    </div>
  );
}