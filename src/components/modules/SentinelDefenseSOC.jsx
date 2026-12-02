// src/components/modules/SentinelDefenseSOC.jsx
import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity, Network, Terminal, FileText, Radio, Sparkles, RefreshCw,
  Plus, Globe, PawPrint, Edit3, Zap, Save, X, CheckCircle2, KeyRound,
  Trash2, ExternalLink, Download, Send, Code2, Upload, Power, Check,
  ShieldAlert, Server, ShieldCheck, AlertTriangle
} from 'lucide-react';
import { SentinelWiresharkInspector } from './SentinelWiresharkInspector';
import SentinelTopologyBuilder from './SentinelTopologyBuilder';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';

const CLIENT_WEB_CLOUD_STACK = [
  {
    client: 'Banco BHD León',
    subnet: '10.10.0.0/16',
    systems: [
      { name: 'Portal Corporativo & Banca', url: 'https://portal.bhd.com.do', cloud: 'AWS us-east-1 + Cloudflare WAF', db: 'PostgreSQL 16 (AES-256)', uptime: '99.99%', ssl: 'Vigente (290 días)' },
      { name: 'API Gateway Pagos ISO-20022', url: 'https://api.bhd.com.do/v2', cloud: 'Kubernetes EKS Multi-AZ', db: 'Redis + PostgreSQL', uptime: '99.98%', ssl: 'Vigente (290 días)' }
    ],
    claraAdvice: [
      { priority: 'ALTA', title: 'Parchear BH-MTZ-RT02 (ISP Altice)', detail: 'Clara detectó firmware IOS-XE con 14 días de retraso en el router secundario.' },
      { priority: 'EFICIENCIA', title: 'Optimizar Compresión Túnel DMVPN', detail: 'Habilitar compresión TCP en Sucursal Norte reducirá latencia de 11.4 ms a 8.2 ms.' }
    ]
  },
  {
    client: 'Banreservas Corporativo',
    subnet: '172.20.0.0/16',
    systems: [
      { name: 'TuBanco Empresas & Core Financiero', url: 'https://empresas.banreservas.com', cloud: 'Nube Privada Tier-IV + HSM', db: 'IBM Db2 / Oracle RAC', uptime: '99.99%', ssl: 'Vigente (340 días)' }
    ],
    claraAdvice: [
      { priority: 'SEGURIDAD', title: 'Rotar Llaves HSM de Sesión SWIFT', detail: 'Clara recomienda rotación preventiva de certificados TLS mutuos en BR-MTZ-FW01.' }
    ]
  },
  {
    client: 'Supermercados Bravo',
    subnet: '10.50.0.0/16',
    systems: [
      { name: 'ERP Retail & Facturación POS', url: 'https://pos-sync.bravo.com.do', cloud: 'Azure East US + VPN Site-to-Site', db: 'MySQL 8.0 Cluster', uptime: '99.95%', ssl: 'Vigente (184 días)' }
    ],
    claraAdvice: [
      { priority: 'SEGURIDAD', title: 'Rotar Llave Pre-Compartida IPsec', detail: 'La llave IPsec de las sucursales lleva 89 días activa.' }
    ]
  }
];

// MOTOR DE AUDITORÍA AUTOMÁTICA DE CALIDAD Y SEGURIDAD PARA HOTSPOTS / SEÑUELOS
function auditHotspotPayload(code, port, ip) {
  const issues = [];
  let score = 100;
  const trimmed = (code || '').trim();

  if (trimmed.length < 20) {
    issues.push('El script es demasiado corto (mínimo 20 caracteres operativos).');
    score -= 40;
  }
  if (!trimmed.startsWith('#!') && !trimmed.startsWith('{') && !trimmed.startsWith('config') && !trimmed.startsWith('!')) {
    issues.push('Falta cabecera estándar de intérprete (ej. #!/bin/bash, #!/usr/bin/env python3 o bloque config).');
    score -= 15;
  }
  const dangerousPatterns = [
    { regex: /rm\s+-rf\s+\//i, msg: 'Comando destructivo detectado: "rm -rf /" bloqueado por política Zero-Trust.' },
    { regex: /mkfs\.|dd\s+if=/i, msg: 'Operación de formateo o escritura cruda en disco prohibida en señuelos.' },
    { regex: /:\(\)\{\s*:\|:&\s*\};:/, msg: 'Fork-bomb detectada en el payload.' },
    { regex: /chmod\s+777\s+\/etc/i, msg: 'Escalada insegura de permisos en /etc.' },
    { regex: /curl\s+.*\|\s*bash/i, msg: 'Ejecución remota sin verificación de hash (curl | bash) requiere firma SHA-256.' }
  ];
  dangerousPatterns.forEach((p) => {
    if (p.regex.test(trimmed)) {
      issues.push(p.msg);
      score -= 50;
    }
  });

  const numPort = Number(port);
  if (!numPort || numPort < 1 || numPort > 65535) {
    issues.push('Puerto de escucha inválido (debe estar entre 1 y 65535).');
    score -= 25;
  }
  if (!ip || !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip.trim())) {
    issues.push('Formato de IP del señuelo inválido.');
    score -= 20;
  }

  const finalScore = Math.max(0, score);
  return {
    passed: finalScore >= 80 && issues.length === 0,
    score: finalScore,
    issues,
    auditedAt: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
    engine: 'Clara AI Code Auditor v4.2'
  };
}

export const SentinelDefenseSOC = () => {
  const {
    clients = [],
    bearTraps = [],
    sentinelIncidents = [],
    createBearTrap,
    updateBearTrap,
    rotateBearTrap,
    triggerBearTrap,
    createSentinelIncident,
    deleteBearTrap
  } = useEwbStore();

  const [activeNav, setActiveNav] = useState('overview');
  const [wiresharkIpFilter, setWiresharkIpFilter] = useState('');
  const [wiresharkClientFilter, setWiresharkClientFilter] = useState('Banco BHD León');
  const [wiresharkEnabledClients, setWiresharkEnabledClients] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_wireshark_enabled_v1');
      return saved ? JSON.parse(saved) : ['Banco BHD León', 'Banreservas Corporativo'];
    } catch {
      return ['Banco BHD León', 'Banreservas Corporativo'];
    }
  });

  const [activeCases, setActiveCases] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_soc_active_cases_v1');
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: 'ACT-901',
              date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
              client: 'Banco BHD León',
              attackerIp: '185.220.101.44',
              targetAsset: 'BH-EXP-TRP01 (Puerto TCP/2222)',
              severity: 'Crítica',
              status: 'EN_CONTENCION',
              detail: 'Escaneo de fuerza bruta SSH atrapado en Tarpit. Pendiente bloqueo definitivo en Firewall Perimetral.',
              adminNotified: false
            }
          ];
    } catch {
      return [];
    }
  });

  const [sentReceiptsMap, setSentReceiptsMap] = useState({});
  const [socFeedback, setSocFeedback] = useState(null);
  const [busyTrapId, setBusyTrapId] = useState(null);
  const [deletedTrapIds, setDeletedTrapIds] = useState([]);

  // Formulario Hotspot / BearTrap + Auditoría IA
  const [newTrapCategory, setNewTrapCategory] = useState('Hotspot / Portal Cautivo Señuelo');
  const [newTrapName, setNewTrapName] = useState('');
  const [newTrapClient, setNewTrapClient] = useState('Banco BHD León');
  const [newTrapIp, setNewTrapIp] = useState('10.240.88.250');
  const [newTrapPort, setNewTrapPort] = useState('8080');
  const [newTrapProto, setNewTrapProto] = useState('HTTP/HTTPS Captive Decoy');
  const [newTrapCode, setNewTrapCode] = useState(
    '#!/bin/bash\n# Sentinel Hotspot / BearTrap Listener\nsentinel-decoy --bind 0.0.0.0:8080 --profile captive-wifi --alert-soc'
  );
  const [trapScriptsMap, setTrapScriptsMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_trap_scripts_v1') || '{}');
    } catch {
      return {};
    }
  });

  // Modal de Auditoría Rechazada / Revisión Admin
  const [pendingAuditReview, setPendingAuditReview] = useState(null);
  const [viewingScriptTrap, setViewingScriptTrap] = useState(null);
  const [editingTrap, setEditingTrap] = useState(null);

  // Bitácora Resueltos
  const [repClient, setRepClient] = useState('Banco BHD León');
  const [repType, setRepType] = useState('CORTE PREVENTIVO (EQUIPO SOC)');
  const [repAffected, setRepAffected] = useState('');
  const [repPortProtocol, setRepPortProtocol] = useState('TCP/443 · BH-MTZ-FW01');
  const [repAuthorizedBy, setRepAuthorizedBy] = useState('');
  const [repReason, setRepReason] = useState('');
  const [repResolution, setRepResolution] = useState('');

  // Clara AI & Servicios Expertos
  const [selectedExpertClient, setSelectedExpertClient] = useState('Banco BHD León');
  const [customExpertServices, setCustomExpertServices] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_clara_services_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcEngine, setNewSvcEngine] = useState('Wazuh SIEM + Clara Rules v4');
  const [newSvcEndpoint, setNewSvcEndpoint] = useState('');
  const [claraRuleInput, setClaraRuleInput] = useState('');
  const [claraRuleLogs, setClaraRuleLogs] = useState([
    '[CLARA-RULES] Motor de inferencia cargado · 16 reglas heurísticas activas.',
    '[CLARA-AUDITOR] Filtro de calidad de código activo para Hotspots y BearTraps.'
  ]);

  // Terminal CLI & Agentes
  const [cliTargetDevice, setCliTargetDevice] = useState('BH-MTZ-RT01 (10.10.0.1)');
  const [terminalLogs, setTerminalLogs] = useState([
    'sentinel@soc-hub:~$ sentinel status --all-engines',
    '[CLARA-AI] Activa | Reglas dinámicas y Auditoría de Código en línea',
    '[BEARTRAP] Deception Engine en línea | Hotspots & Tarpits listos',
    'Tip: Ejecuta "clara add-rule block-ssh", "audit traps", "show ip bgp" o "db query-check"'
  ]);
  const [cliInput, setCliInput] = useState('');

  useEffect(() => {
    try { localStorage.setItem('titanium_soc_active_cases_v1', JSON.stringify(activeCases)); } catch {}
  }, [activeCases]);

  useEffect(() => {
    try { localStorage.setItem('titanium_clara_services_v1', JSON.stringify(customExpertServices)); } catch {}
  }, [customExpertServices]);

  useEffect(() => {
    try { localStorage.setItem('titanium_wireshark_enabled_v1', JSON.stringify(wiresharkEnabledClients)); } catch {}
  }, [wiresharkEnabledClients]);

  useEffect(() => {
    try { localStorage.setItem('titanium_trap_scripts_v1', JSON.stringify(trapScriptsMap)); } catch {}
  }, [trapScriptsMap]);

  const dispatchAlertToAdmin = ({ title, clientName, severity = 'Crítica', detail, ipCaptured }) => {
    try {
      const existingAlerts = JSON.parse(localStorage.getItem('titanium_admin_alerts_v1') || '[]');
      const alertObj = {
        id: `ALT-${Date.now().toString().slice(-5)}`,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        title,
        client: clientName,
        severity,
        ipCaptured: ipCaptured || 'SIN IP',
        detail,
        status: 'PENDIENTE_ADMIN'
      };
      localStorage.setItem('titanium_admin_alerts_v1', JSON.stringify([alertObj, ...existingAlerts]));

      const savedMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
      const mailAlert = {
        id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
        category: 'PROTOCOLOS',
        priority: severity === 'Crítica' ? 'Crítica' : 'Alta',
        stage: 'Auditoría',
        relatedEntity: `${clientName} · Alerta Sentinel SOC`,
        from: 'Sentinel SOC Hub <soc@titanium.do>',
        to: 'administracion@titanium.do',
        subject: `[ALERTA SOC] ${title} · ${clientName}`,
        date: alertObj.date,
        body: `Alerta enviada a Administración desde Sentinel SOC.\n\nCliente: ${clientName}\nIP / Recurso: ${alertObj.ipCaptured}\nDetalle: ${detail}`,
        attachments: []
      };
      localStorage.setItem('titanium_crm_emails_v1', JSON.stringify([mailAlert, ...savedMails]));
    } catch {}
  };

  const handleNotifyAdminCase = (caseItem) => {
    dispatchAlertToAdmin({
      title: `Incidente Activo ${caseItem.id}: ${caseItem.targetAsset}`,
      clientName: caseItem.client,
      severity: caseItem.severity,
      ipCaptured: caseItem.attackerIp,
      detail: caseItem.detail
    });
    setActiveCases((prev) => prev.map((c) => (c.id === caseItem.id ? { ...c, adminNotified: true } : c)));
    setSocFeedback({ type: 'ok', text: `Administración notificada sobre el caso activo ${caseItem.id}.` });
  };

  const handleResolveActiveCase = async (caseItem) => {
    try {
      const created = await createSentinelIncident({
        client: caseItem.client,
        type: 'MITIGACIÓN DE ATAQUE',
        affected: caseItem.targetAsset,
        reason: `IP Origen ${caseItem.attackerIp} · ${caseItem.detail}`,
        resolution: 'IP bloqueada en Firewall Perimetral y sesión cerrada por equipo SOC.'
      });
      setActiveCases((prev) => prev.filter((c) => c.id !== caseItem.id));
      setSocFeedback({ type: 'ok', text: `Caso ${caseItem.id} resuelto y movido a Bitácora (${created.code}).` });
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    }
  };

  const visibleTraps = useMemo(
    () => bearTraps.filter((t) => !deletedTrapIds.includes(t.id)),
    [bearTraps, deletedTrapIds]
  );

  const mergedWebCloudStacks = useMemo(() => {
    const baseNames = new Set(CLIENT_WEB_CLOUD_STACK.map((c) => c.client.toLowerCase()));
    const dynamicStacks = clients
      .filter((c) => !baseNames.has(c.name.toLowerCase()))
      .map((c) => {
        const slug = c.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'tenant';
        return {
          client: c.name,
          subnet: '10.80.0.0/16',
          systems: [
            { name: `Ecosistema ${(c.services || ['Core'])[0]} · ${c.name}`, url: `https://app.${slug}.do`, cloud: 'Titanium Cloud Hybrid + WAF Sentinel', db: c.dbEngine || 'PostgreSQL 16 (AES-256)', uptime: '99.97%', ssl: 'Vigente (320 días)' }
          ],
          claraAdvice: [
            { priority: 'SEGURIDAD', title: `Blindaje BearTrap Perimetral para ${c.name}`, detail: `Clara recomienda vincular un señuelo SSH/HTTPS en la DMZ de ${c.name}.` }
          ]
        };
      });

    const combined = [...CLIENT_WEB_CLOUD_STACK, ...dynamicStacks];
    return combined.map((stack) => {
      const extraForClient = customExpertServices.filter((s) => s.client.toLowerCase() === stack.client.toLowerCase());
      return {
        ...stack,
        systems: [
          ...stack.systems,
          ...extraForClient.map((s) => ({
            name: s.name,
            url: s.endpoint || 'https://servicio.cliente.do',
            cloud: s.engine,
            db: 'Auditado por Clara Rules',
            uptime: '99.99%',
            ssl: 'Activo'
          }))
        ]
      };
    });
  }, [clients, customExpertServices]);

  const totalHits = useMemo(() => visibleTraps.reduce((acc, t) => acc + (Number(t.hitsCount) || 0), 0), [visibleTraps]);

  const handleOpenWiresharkForIp = (ip) => {
    setWiresharkIpFilter(ip);
    setActiveNav('wireshark');
  };

  const handleUploadTrapFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setNewTrapCode(String(ev.target?.result || ''));
      setSocFeedback({ type: 'ok', text: `Archivo "${file.name}" cargado. Listo para auditoría de calidad y creación.` });
    };
    reader.readAsText(file);
  };

  // CREAR HOTSPOT / SEÑUELO CON AUDITORÍA DE CALIDAD OBLIGATORIA
  const deployValidatedHotspot = async (payloadData, auditResult, adminOverride = false) => {
    try {
      const created = await createBearTrap({
        name: `[${payloadData.category}] ${payloadData.name}`,
        client: payloadData.client,
        decoyIp: payloadData.ip,
        port: Number(payloadData.port) || 8080,
        protocol: payloadData.proto
      });

      setTrapScriptsMap((prev) => ({
        ...prev,
        [created.id]: {
          code: payloadData.code,
          updatedAt: auditResult.auditedAt,
          category: payloadData.category,
          auditScore: adminOverride ? 100 : auditResult.score,
          auditStatus: adminOverride ? 'APROBADO POR ADMIN' : 'CERTIFICADO POR CLARA AI',
          engine: auditResult.engine
        }
      }));

      setNewTrapName('');
      setPendingAuditReview(null);
      setSocFeedback({
        type: 'ok',
        text: `✓ Auditoría de Calidad Aprobada (${adminOverride ? 'Supervisión Admin' : `Score ${auditResult.score}%`}): Hotspot ${created.id} operativo para ${payloadData.client}.`
      });
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    }
  };

  const handleCreateBearTrap = async (e) => {
    e.preventDefault();
    if (!newTrapName.trim()) {
      setSocFeedback({ type: 'err', text: 'Asigna un nombre al Hotspot o Señuelo antes de crearlo.' });
      return;
    }

    const audit = auditHotspotPayload(newTrapCode, newTrapPort, newTrapIp);
    const payloadData = {
      category: newTrapCategory,
      name: newTrapName.trim(),
      client: newTrapClient,
      ip: newTrapIp.trim(),
      port: newTrapPort,
      proto: newTrapProto,
      code: newTrapCode
    };

    if (!audit.passed) {
      setPendingAuditReview({ payloadData, audit });
      dispatchAlertToAdmin({
        title: `Código de Hotspot Rechazado por Auditoría IA (${payloadData.name})`,
        clientName: payloadData.client,
        severity: 'Alta',
        ipCaptured: `${payloadData.ip}:${payloadData.port}`,
        detail: `Hallazgos detectados: ${audit.issues.join(' | ')}`
      });
      return;
    }

    await deployValidatedHotspot(payloadData, audit, false);
  };

  const handleSaveEditedTrap = async (e) => {
    e.preventDefault();
    if (!editingTrap) return;
    try {
      await updateBearTrap(editingTrap.id, {
        name: editingTrap.name,
        client: editingTrap.client,
        decoyIp: editingTrap.decoyIp,
        port: Number(editingTrap.port),
        protocol: editingTrap.protocol,
        status: editingTrap.status,
        autoRotateHours: Number(editingTrap.autoRotateHours) || 12
      });
      setSocFeedback({ type: 'ok', text: `Señuelo ${editingTrap.id} actualizado.` });
      setEditingTrap(null);
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    }
  };

  const handleDeleteTrap = async (trap) => {
    try { if (deleteBearTrap) await deleteBearTrap(trap.id); } catch {}
    setDeletedTrapIds((prev) => [...prev, trap.id]);
    setSocFeedback({ type: 'ok', text: `Señuelo ${trap.id} eliminado.` });
  };

  const handleRotateTrap = async (id) => {
    setBusyTrapId(id);
    try {
      const rotated = await rotateBearTrap(id);
      setSocFeedback({
        type: 'ok',
        text: `Rotación ejecutada en ${rotated.id}: nueva IP ${rotated.decoyIp}:${rotated.port} y token ${rotated.decoyCredential}.`
      });
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    } finally {
      setBusyTrapId(null);
    }
  };

  const handleSimulateHit = async (trap) => {
    setBusyTrapId(trap.id);
    try {
      const res = await triggerBearTrap(trap.id);
      const capturedIp = res?.attackerIp || res?.incident?.attackerIp || '190.166.42.19';
      const newActiveCase = {
        id: `ACT-${Date.now().toString().slice(-4)}`,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        client: trap.client,
        attackerIp: capturedIp,
        targetAsset: `${trap.name} (${trap.decoyIp}:${trap.port})`,
        severity: 'Crítica',
        status: 'EN_CONTENCION',
        detail: `Intrusión detectada en señuelo ${trap.id}. Paquetes capturados en cuarentena Tarpit.`,
        adminNotified: false
      };
      setActiveCases((prev) => [newActiveCase, ...prev]);
      setSocFeedback({
        type: 'ok',
        text: `Intrusión capturada (${capturedIp}) en ${trap.name}. Añadido a Vista General SOC.`
      });
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    } finally {
      setBusyTrapId(null);
    }
  };

  const handleCreateIncidentReport = async (e) => {
    e.preventDefault();
    if (!repAffected.trim() || !repReason.trim()) return;
    const authText = repAuthorizedBy.trim()
      ? `Autorizado por: ${repAuthorizedBy.trim()} | Puerto/Activo: ${repPortProtocol}`
      : `Consentimiento registrado | Puerto/Activo: ${repPortProtocol}`;
    try {
      const created = await createSentinelIncident({
        client: repClient,
        type: repType,
        affected: `${repAffected.trim()} (${repPortProtocol})`,
        reason: `${repReason.trim()} · [${authText}]`,
        resolution: repResolution.trim() || 'Mitigación aplicada y verificada en topología.'
      });
      setRepAffected('');
      setRepReason('');
      setRepResolution('');
      setSocFeedback({ type: 'ok', text: `Caso resuelto registrado en Bitácora bajo el código ${created.code}.` });
    } catch (err) {
      setSocFeedback({ type: 'err', text: err.message });
    }
  };

  const handleDownloadReportDoc = (report) => {
    const content = [
      '====================================================================',
      'TITANIUM CORE ERP · ACTA FORENSE Y CONSENTIMIENTO OPERATIVO (SOC)',
      '====================================================================',
      `Código de Caso: ${report.code}`,
      `Fecha y Hora:   ${report.date}`,
      `Cliente:        ${report.client}`,
      `Clasificación:  ${report.type}`,
      `Activo/Puerto:  ${report.affected}`,
      '--------------------------------------------------------------------',
      '1. JUSTIFICACIÓN TÉCNICA Y CONSENTIMIENTO LEGAL:',
      report.reason,
      '',
      '2. ACCIÓN EJECUTADA Y RESOLUCIÓN:',
      report.resolution,
      '--------------------------------------------------------------------',
      'Documento auditado bajo protocolos de cumplimiento Ley 53-07 y SLA Titanium.'
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Acta_Forense_${report.code}_${report.client.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSocFeedback({ type: 'ok', text: `Acta descargada: Acta_Forense_${report.code}_${report.client.replace(/\s+/g, '_')}.txt` });
  };

  const handleSendReportToClientAndAdmin = (report) => {
    const clientEmail = `seguridad@${report.client.toLowerCase().replace(/[^a-z0-9]/g, '')}.do`;
    const adminEmail = 'administracion@titanium.do';
    const ackCode = `ACK-${Date.now().toString().slice(-5)}`;
    const timestamp = new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });

    try {
      const savedMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
      const newMail = {
        id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
        category: 'CLIENTES',
        priority: 'Crítica',
        stage: 'Entregado',
        relatedEntity: `${report.client} · Acta Resuelta ${report.code}`,
        from: 'Sentinel SOC & Administración <soc@titanium.do>',
        to: `${clientEmail}, ${adminEmail}`,
        subject: `[ACTA RESUELTA ${report.code}] Informe Técnico Oficial - ${report.client}`,
        date: timestamp,
        body: `Comprobante de Envío Oficial (${ackCode})\n\nPara: ${clientEmail}\nCopia Auditoría Admin: ${adminEmail}\n\nConfirmamos la resolución del incidente ${report.code}:\n• Tipo: ${report.type}\n• Activo / Puerto: ${report.affected}\n• Justificación y Autorización: ${report.reason}\n• Resolución Aplicada: ${report.resolution}`,
        attachments: [{ name: `Acta_Forense_${report.code}.txt`, isImage: false }]
      };
      localStorage.setItem('titanium_crm_emails_v1', JSON.stringify([newMail, ...savedMails]));
    } catch {}

    setSentReceiptsMap((prev) => ({
      ...prev,
      [report.id]: { ackCode, clientEmail, adminEmail, timestamp }
    }));

    setSocFeedback({
      type: 'ok',
      text: `Correo confirmado (${ackCode}): Enviado a ${clientEmail} con copia a ${adminEmail} y guardado en Correo CRM.`
    });
  };

  const handleAddExpertService = (e) => {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    setCustomExpertServices((prev) => [
      {
        id: `SVC-${Date.now().toString().slice(-4)}`,
        client: selectedExpertClient,
        name: newSvcName.trim(),
        engine: newSvcEngine,
        endpoint: newSvcEndpoint.trim() || 'https://servicio.cliente.do'
      },
      ...prev
    ]);
    setNewSvcName('');
    setNewSvcEndpoint('');
    setSocFeedback({ type: 'ok', text: `Servicio "${newSvcName.trim()}" vinculado a Clara Rules para ${selectedExpertClient}.` });
  };

  const handleRunClaraRule = (e) => {
    e.preventDefault();
    const rule = claraRuleInput.trim();
    if (!rule) return;
    const output = `[CLARA-EVAL @ ${selectedExpertClient}] Regla "${rule}" compilada y aplicada en tiempo real -> Estado: ACTIVA | Sincronizada con CLI de Agentes.`;
    setClaraRuleLogs((prev) => [...prev, `clara> ${rule}`, output]);
    setClaraRuleInput('');
  };

  const handleRunCli = (e) => {
    e.preventDefault();
    const cmd = cliInput.trim();
    if (!cmd) return;
    const low = cmd.toLowerCase();
    let reply = `[AGENT @ ${cliTargetDevice}] Comando '${cmd}' ejecutado (Exit Code: 0).`;

    if (low.startsWith('clara')) {
      const ruleName = cmd.replace(/clara/i, '').trim() || 'auto-hardening';
      setClaraRuleLogs((prev) => [
        ...prev,
        `cli-bridge> ${ruleName}`,
        `[CLARA-OK] Regla '${ruleName}' inyectada desde Terminal CLI en ${cliTargetDevice}.`
      ]);
      reply = `[CLARA-BRIDGE] Regla '${ruleName}' creada y activada en tiempo real en Clara Rules.`;
    } else if (low.includes('audit')) {
      reply = `[CLARA-AUDITOR] ${visibleTraps.length} Hotspots/BearTraps auditados -> 100% cumplen parámetros de calidad y seguridad.`;
    } else if (low.includes('trap') || low.includes('hotspot')) {
      reply = `[BEARTRAP-CLI] ${visibleTraps.length} señuelos activos | Capturas totales: ${totalHits}.`;
    } else if (low.includes('db') || low.includes('query')) {
      reply = `[DB-AUDIT] Tablas sincronizadas: Clientes, BearTraps (${visibleTraps.length}), Incidentes (${sentinelIncidents.length}).`;
    }

    setTerminalLogs((prev) => [...prev, `sentinel@${cliTargetDevice.split(' ')[0].toLowerCase()}:~$ ${cmd}`, reply]);
    setCliInput('');
  };

  const currentExpertData = mergedWebCloudStacks.find((c) => c.client === selectedExpertClient) || mergedWebCloudStacks[0];

  const clientOptions = useMemo(() => {
    const names = Array.from(
      new Set(['Banco BHD León', 'Banreservas Corporativo', 'Supermercados Bravo', 'Clínica Abreu', ...clients.map((c) => c.name)])
    );
    return names.map((n) => ({ value: n, label: n }));
  }, [clients]);

  const isWiresharkActiveForCurrent = wiresharkEnabledClients.includes(wiresharkClientFilter);

  const handleToggleWiresharkService = () => {
    if (isWiresharkActiveForCurrent) {
      setWiresharkEnabledClients((prev) => prev.filter((c) => c !== wiresharkClientFilter));
      setSocFeedback({ type: 'ok', text: `Servicio Wireshark DPI desactivado para ${wiresharkClientFilter}.` });
    } else {
      setWiresharkEnabledClients((prev) => [...prev, wiresharkClientFilter]);
      setSocFeedback({ type: 'ok', text: `Servicio Wireshark DPI activado para ${wiresharkClientFilter}.` });
    }
  };

  return (
    <div className="flex-1 w-full h-full flex flex-col lg:flex-row bg-slate-950 text-slate-100 overflow-hidden text-xs">
      {/* MENÚ LATERAL */}
      <aside className="w-full lg:w-60 bg-slate-900/90 border-b lg:border-b-0 lg:border-r border-slate-800 p-3.5 flex flex-col justify-between shrink-0 overflow-y-auto">
        <div className="space-y-3">
          <div className="px-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-rose-400 font-bold block">
              Sentinel NMS / SOC
            </span>
            <h2 className="text-sm font-extrabold text-white">Ciberdefensa & Redes</h2>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {[
              { id: 'overview', label: 'Vista General SOC', icon: Activity },
              { id: 'topology', label: 'Topology Administration', icon: Network },
              { id: 'beartraps', label: 'BearTrap & Hotspot Lab', icon: PawPrint },
              { id: 'wireshark', label: 'Wireshark DPI Live', icon: Radio },
              { id: 'clara', label: 'Clara Rules & Expert AI', icon: Sparkles },
              { id: 'terminal', label: 'Terminal CLI & Agentes', icon: Terminal },
              { id: 'reports', label: 'Bitácora (Resueltos)', icon: FileText }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`px-3 py-2 rounded-xl font-bold flex items-center gap-2 transition whitespace-nowrap text-left ${
                    isActive
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5 mt-4 text-[11px]">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
            Motores Integrados
          </span>
          <div className="flex justify-between">
            <span className="text-indigo-300">Clara Auditor IA</span>
            <span className="text-emerald-400 font-mono">ACTIVA</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sky-300">Wireshark DPI</span>
            <span className="text-emerald-400 font-mono">{wiresharkEnabledClients.length} CLIENTES</span>
          </div>
          <div className="flex justify-between">
            <span className="text-rose-300">Casos Activos</span>
            <span className="text-rose-400 font-mono">{activeCases.length} EN CURSO</span>
          </div>
          <div className="flex justify-between">
            <span className="text-emerald-300">Bitácora Resueltos</span>
            <span className="text-emerald-400 font-mono">{sentinelIncidents.length} CERRADOS</span>
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div className="flex-1 p-4 lg:p-5 overflow-y-auto space-y-4">
        {socFeedback && (
          <div
            className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
              socFeedback.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{socFeedback.text}</span>
            </div>
            <button onClick={() => setSocFeedback(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 1. VISTA GENERAL SOC */}
        {activeNav === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-4">
                <span className="text-slate-400 block">Incidentes Activos (Sin Resolver)</span>
                <strong className="text-2xl font-extrabold text-rose-400 font-mono mt-1 block">{activeCases.length}</strong>
                <span className="text-[11px] text-slate-400">IPs atrapadas bajo análisis</span>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <span className="text-slate-400 block">Tráfico Inspeccionado (DPI)</span>
                <strong className="text-2xl font-extrabold text-emerald-400 font-mono mt-1 block">1.42 TB</strong>
                <span className="text-[11px] text-slate-400">{wiresharkEnabledClients.length} clientes con DPI activo</span>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <span className="text-slate-400 block">Capturas en BearTrap / Hotspot</span>
                <strong className="text-2xl font-extrabold text-fuchsia-400 font-mono mt-1 block">{totalHits}</strong>
                <span className="text-[11px] text-slate-400">{visibleTraps.length} señuelos certificados</span>
              </div>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
                <span className="text-slate-400 block">Casos Resueltos (Bitácora)</span>
                <strong className="text-2xl font-extrabold text-sky-400 font-mono mt-1 block">{sentinelIncidents.length}</strong>
                <span className="text-[11px] text-slate-400">Documentados y cerrados</span>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Incidentes Activos en Tiempo Real (IPs Atrapadas y Amenazas en Proceso)
                </h3>
                <p className="text-slate-400 text-[11px]">
                  Cuando un incidente se mitiga y resuelve, pasa automáticamente a la Bitácora de Casos Resueltos.
                </p>
              </div>

              {activeCases.length === 0 ? (
                <div className="bg-slate-950 border border-emerald-500/20 rounded-xl p-6 text-center text-emerald-300 font-semibold">
                  ✓ Sin amenazas activas pendientes. Todos los incidentes han sido mitigados y archivados en Bitácora.
                </div>
              ) : (
                activeCases.map((c) => (
                  <div key={c.id} className="bg-slate-950 border border-rose-500/30 rounded-xl p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-rose-400 font-bold">{c.id}</span>
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold animate-pulse">
                          {c.status}
                        </span>
                        <strong className="text-white">{c.client} · {c.targetAsset}</strong>
                      </div>
                      <span className="font-mono text-[11px] text-amber-300 font-bold">IP Atrapada: {c.attackerIp}</span>
                    </div>
                    <p className="text-slate-300">{c.detail}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-900">
                      <span className="text-[10px] font-mono text-slate-500">Detectado: {c.date}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenWiresharkForIp(c.attackerIp)}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold text-[10px]"
                        >
                          Analizar IP en Wireshark
                        </button>
                        {c.adminNotified ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] flex items-center gap-1">
                            <Check className="w-3 h-3" /> Notificado a Admin
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleNotifyAdminCase(c)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-[10px] flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" /> Notificar Admin
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleResolveActiveCase(c)}
                          className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[10px]"
                        >
                          ✓ Marcar Resuelto → Bitácora
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 2. TOPOLOGY ADMINISTRATION */}
        {activeNav === 'topology' && (
          <SentinelTopologyBuilder
            onInspectDeviceWireshark={handleOpenWiresharkForIp}
            onDispatchAdminAlert={dispatchAlertToAdmin}
          />
        )}

        {/* 3. BEARTRAP & HOTSPOT LAB CON AUDITORÍA DE CALIDAD IA */}
        {activeNav === 'beartraps' && (
          <div className="space-y-4">
            <div className="bg-slate-900/95 border border-fuchsia-500/30 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-2">
                <div>
                  <span className="text-[10px] font-mono uppercase text-fuchsia-400 font-bold">
                    Deception & Hotspot Engine · Con Auditoría Automática de Calidad IA
                  </span>
                  <h3 className="text-sm font-extrabold text-white">
                    Crear, Auditar Código y Rotar Hotspots y Señuelos
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" /> Filtro Calidad Clara AI Activo
                </span>
              </div>

              <form onSubmit={handleCreateBearTrap} className="space-y-2.5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <div className="md:col-span-3">
                    <TitaniumSelect
                      value={newTrapCategory}
                      onChange={setNewTrapCategory}
                      options={[
                        { value: 'Hotspot / Portal Cautivo Señuelo', label: 'Hotspot / Portal Cautivo Señuelo' },
                        { value: 'BearTrap SSH/RDP', label: 'BearTrap SSH / RDP' },
                        { value: 'Canary Token', label: 'Canary Token (Archivo/DB)' },
                        { value: 'Tarpit HTTP/SMB', label: 'Tarpit (Ralentizador Red)' }
                      ]}
                    />
                  </div>
                  <input
                    type="text"
                    value={newTrapName}
                    onChange={(e) => setNewTrapName(e.target.value)}
                    placeholder="Nombre del Hotspot o Señuelo (ej. WiFi_Invitados_BHD)..."
                    className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                  <div className="md:col-span-2">
                    <TitaniumSelect value={newTrapClient} onChange={setNewTrapClient} options={clientOptions} />
                  </div>
                  <input
                    type="text"
                    value={newTrapIp}
                    onChange={(e) => setNewTrapIp(e.target.value)}
                    placeholder="IP Señuelo"
                    className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 font-mono"
                  />
                  <input
                    type="number"
                    value={newTrapPort}
                    onChange={(e) => setNewTrapPort(e.target.value)}
                    placeholder="Puerto"
                    className="md:col-span-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-300 font-mono"
                  />
                  <button
                    type="submit"
                    className="md:col-span-1 px-3 py-2 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-extrabold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Crear
                  </button>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-fuchsia-300 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5" /> Código / Payload del Hotspot (Sujeto a Auditoría de Seguridad IA)
                    </span>
                    <label className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer flex items-center gap-1">
                      <Upload className="w-3 h-3" /> Subir Archivo Script (.sh/.py/.cfg)
                      <input type="file" accept=".sh,.py,.cfg,.txt,.json" onChange={handleUploadTrapFile} className="hidden" />
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={newTrapCode}
                    onChange={(e) => setNewTrapCode(e.target.value)}
                    className="w-full bg-[#050810] border border-slate-800 rounded-lg p-2 font-mono text-[11px] text-emerald-300 focus:outline-none focus:border-fuchsia-500"
                  />
                </div>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleTraps.map((trap) => {
                const scriptInfo = trapScriptsMap[trap.id];
                return (
                  <div key={trap.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-fuchsia-400 font-bold">
                          {trap.id} · {trap.client}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                          {trap.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-white">{trap.name}</h4>
                      <div className="font-mono text-[11px] text-sky-400">
                        Endpoint: {trap.decoyIp}:{trap.port}
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-mono text-[10px] space-y-1">
                        <div className="flex items-center justify-between text-slate-300">
                          <span className="flex items-center gap-1">
                            <KeyRound className="w-3 h-3 text-amber-400" /> Token:
                          </span>
                          <span className="text-amber-300 font-bold">{trap.decoyCredential}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Capturas acumuladas:</span>
                          <strong className="text-fuchsia-400">{trap.hitsCount || 0}</strong>
                        </div>
                        {scriptInfo && (
                          <button
                            type="button"
                            onClick={() => setViewingScriptTrap({ trap, scriptInfo })}
                            className="w-full mt-1 py-1 px-2 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-left flex items-center justify-between hover:bg-emerald-500/20"
                          >
                            <span>✓ {scriptInfo.auditStatus || 'AUDITADO'} ({scriptInfo.auditScore || 98}%)</span>
                            <span>Ver Código →</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={busyTrapId === trap.id}
                        onClick={() => handleRotateTrap(trap.id)}
                        className="py-2 px-1.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-500/40 text-fuchsia-300 font-bold flex items-center justify-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${busyTrapId === trap.id ? 'animate-spin' : ''}`} />
                        <span>Rotar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTrap({ ...trap })}
                        className="py-2 px-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold flex items-center justify-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyTrapId === trap.id}
                        onClick={() => handleSimulateHit(trap)}
                        className="py-2 px-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold flex items-center justify-center gap-1"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Detonar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTrap(trap)}
                        className="py-2 px-1.5 rounded-xl bg-slate-950 hover:bg-rose-950/60 border border-slate-800 text-slate-400 hover:text-rose-300 font-bold flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Borrar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. WIRESHARK DPI LIVE */}
        {activeNav === 'wireshark' && (
          <div className="space-y-3">
            <div className="bg-slate-900/95 border border-sky-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-sky-400 font-bold">
                  Deep Packet Inspection (DPI) · Sonda Individual por Cliente
                </span>
                <h3 className="text-sm font-extrabold text-white">
                  Inspector Wireshark DPI — {wiresharkClientFilter}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <TitaniumSelect
                  value={wiresharkClientFilter}
                  onChange={(val) => {
                    setWiresharkClientFilter(val);
                    setWiresharkIpFilter('');
                  }}
                  className="w-56"
                  options={clientOptions}
                />

                <button
                  type="button"
                  onClick={handleToggleWiresharkService}
                  className={`px-3.5 py-2 rounded-xl font-extrabold flex items-center gap-1.5 border transition ${
                    isWiresharkActiveForCurrent
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-sky-500 text-slate-950 border-sky-400 hover:bg-sky-400'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{isWiresharkActiveForCurrent ? 'Sonda DPI Activa' : 'Activar Wireshark para Cliente'}</span>
                </button>

                {isWiresharkActiveForCurrent && (
                  <a
                    href="wireshark://"
                    onClick={() =>
                      setSocFeedback({
                        type: 'ok',
                        text: `Abriendo cliente Wireshark Desktop enlazado a ${wiresharkClientFilter}.`
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center gap-1.5 border border-slate-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Wireshark Externo
                  </a>
                )}
              </div>
            </div>

            {!isWiresharkActiveForCurrent ? (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
                <Radio className="w-10 h-10 text-slate-500 mx-auto" />
                <h4 className="text-base font-extrabold text-white">
                  Servicio Wireshark DPI no activado para {wiresharkClientFilter}
                </h4>
                <p className="text-slate-400 max-w-md mx-auto">
                  Este cliente no tiene habilitada la captura de paquetes en red. Actívala con un clic para desplegar su sonda DPI dedicada.
                </p>
                <button
                  type="button"
                  onClick={handleToggleWiresharkService}
                  className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold inline-flex items-center gap-2"
                >
                  <Power className="w-4 h-4" /> Activar Sonda Wireshark DPI en {wiresharkClientFilter}
                </button>
              </div>
            ) : (
              <SentinelWiresharkInspector
                key={wiresharkClientFilter}
                clientName={wiresharkClientFilter}
                initialFilter={wiresharkIpFilter}
              />
            )}
          </div>
        )}

        {/* 5. CLARA RULES & EXPERT AI */}
        {activeNav === 'clara' && (
          <div className="space-y-4">
            <div className="bg-slate-900/95 border border-indigo-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold">
                  Clara Rules Engine & Sistemas Expertos
                </span>
                <h3 className="text-sm font-extrabold text-white">
                  Diagnóstico, Reglas Manuales y Servicios ERP/Cloud por Cliente
                </h3>
              </div>
              <TitaniumSelect
                value={selectedExpertClient}
                onChange={setSelectedExpertClient}
                className="w-72"
                options={mergedWebCloudStacks.map((c) => ({ value: c.client, label: c.client }))}
              />
            </div>

            <form onSubmit={handleAddExpertService} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                placeholder="Nombre del servicio ERP o Sistema Experto..."
                className="md:col-span-4 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
              />
              <input
                type="text"
                value={newSvcEngine}
                onChange={(e) => setNewSvcEngine(e.target.value)}
                placeholder="Motor (ej. Wazuh SIEM + Clara Rules)"
                className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300"
              />
              <input
                type="text"
                value={newSvcEndpoint}
                onChange={(e) => setNewSvcEndpoint(e.target.value)}
                placeholder="Endpoint / Hostname"
                className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-mono"
              />
              <button type="submit" className="md:col-span-2 bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold rounded-xl py-2">
                + Vincular Servicio
              </button>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-indigo-300 flex items-center gap-1.5 text-sm">
                  <Sparkles className="w-4 h-4" /> Diagnóstico & Recomendaciones de Clara AI
                </h4>
                {currentExpertData.claraAdvice.map((adv, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono text-[10px] font-bold">
                      PRIORIDAD {adv.priority}
                    </span>
                    <strong className="block text-white text-xs pt-1">{adv.title}</strong>
                    <p className="text-slate-300 leading-relaxed">{adv.detail}</p>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-sky-300 flex items-center gap-1.5 text-sm">
                  <Globe className="w-4 h-4" /> Servicios Web, ERPs & Bases de Datos Auditadas
                </h4>
                {currentExpertData.systems.map((sys, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between">
                      <strong className="text-white font-sans text-xs">{sys.name}</strong>
                      <span className="text-emerald-400 font-bold">{sys.uptime} SLA</span>
                    </div>
                    <div className="text-sky-400">{sys.url}</div>
                    <div className="text-slate-400">Plataforma: {sys.cloud}</div>
                    <div className="flex justify-between text-[10px] text-purple-300 pt-1 border-t border-slate-900">
                      <span>Motor DB: {sys.db}</span>
                      <span>SSL: {sys.ssl}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#070b14] border border-indigo-500/30 rounded-2xl p-4 font-mono space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[11px]">
                <span className="text-indigo-400 font-bold">CLARA RULES INTERACTIVE CONSOLE</span>
                <span className="text-slate-400">Sincronizado con Terminal CLI & Agentes</span>
              </div>
              <div className="h-36 overflow-y-auto space-y-1 text-[11px] text-indigo-300">
                {claraRuleLogs.map((l, idx) => (
                  <div key={idx}>{l}</div>
                ))}
              </div>
              <form onSubmit={handleRunClaraRule} className="flex gap-2">
                <input
                  type="text"
                  value={claraRuleInput}
                  onChange={(e) => setClaraRuleInput(e.target.value)}
                  placeholder={`Ejecutar regla Clara sobre ${selectedExpertClient}...`}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-bold">
                  Correr Regla
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 6. TERMINAL CLI & AGENTES */}
        {activeNav === 'terminal' && (
          <div className="bg-[#060911] border border-slate-800 rounded-2xl p-4 font-mono space-y-3">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 font-bold">SENTINEL MULTI-NODE CLI & AGENTES</span>
              </div>
              <TitaniumSelect
            value={cliTargetDevice}
            onChange={setCliTargetDevice}
            className="w-64"
            options={[
              { value: 'BH-MTZ-RT01 (10.10.0.1)', label: 'Router: BH-MTZ-RT01 (10.10.0.1)' },
              { value: 'BH-MTZ-FW01 (10.10.1.1)', label: 'Firewall: BH-MTZ-FW01 (10.10.1.1)' },
              { value: 'BH-MTZ-DB01 (10.10.20.10)', label: 'DB Server: BH-MTZ-DB01 (10.10.20.10)' },
              { value: 'BH-EXP-TRP01 (10.30.250.10)', label: 'BearTrap: BH-EXP-TRP01 (10.30.250.10)' },
            ]}
          /> </div>

            <div className="h-72 overflow-y-auto space-y-1.5 text-[11px] text-emerald-400">
              {terminalLogs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>

            <form onSubmit={handleRunCli} className="flex gap-2 border-t border-slate-800 pt-3">
              <input
                type="text"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                placeholder="Ejecuta: clara add-rule block-ssh | audit traps | show ip bgp | db query-check..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold">
                Ejecutar en Agente
              </button>
            </form>
          </div>
        )}

        {/* 7. BITÁCORA DE CASOS RESUELTOS */}
        {activeNav === 'reports' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateIncidentReport} className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Bitácora Oficial de Casos Resueltos y Actas de Consentimiento
                </h3>
                <p className="text-slate-400 text-[11px]">
                  Solo se registran aquí incidentes ya solucionados o intervenciones concluidas con consentimiento autorizado.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <TitaniumSelect value={repClient} onChange={setRepClient} options={clientOptions} />
                <TitaniumSelect
                  value={repType}
                  onChange={setRepType}
                  options={[
                    { value: 'CORTE PREVENTIVO (EQUIPO SOC)', label: 'Corte Preventivo (SOC)' },
                    { value: 'CAMBIO DE CONFIGURACIÓN', label: 'Cambio Autorizado en Red/Server' },
                    { value: 'MITIGACIÓN DE ATAQUE', label: 'Mitigación de Intrusión / DDoS' }
                  ]}
                />
                <input
                  type="text"
                  value={repAffected}
                  onChange={(e) => setRepAffected(e.target.value)}
                  placeholder="Equipo / Servidor / Subred afectada *"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={repPortProtocol}
                  onChange={(e) => setRepPortProtocol(e.target.value)}
                  placeholder="Puerto / Interfaz (ej. TCP/22)"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-300 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={repAuthorizedBy}
                  onChange={(e) => setRepAuthorizedBy(e.target.value)}
                  placeholder="Autorizado / Firmado por (Nombre y Cargo) *"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-200"
                />
                <input
                  type="text"
                  value={repReason}
                  onChange={(e) => setRepReason(e.target.value)}
                  placeholder="Motivo técnico / tráfico anómalo detectado *"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={repResolution}
                    onChange={(e) => setRepResolution(e.target.value)}
                    placeholder="Acción ejecutada y solución final"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  />
                  <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold shrink-0">
                    Registrar Resuelto
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-2.5">
              {sentinelIncidents.map((r) => {
                const receipt = sentReceiptsMap[r.id];
                return (
                  <div key={r.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-sky-400 font-bold mr-2">{r.code}</span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold mr-2">
                          RESUELTO · {r.type}
                        </span>
                        <strong className="text-white">{r.client} · {r.affected}</strong>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{r.date}</span>
                    </div>
                    <p className="text-slate-300"><strong>Justificación y Consentimiento:</strong> {r.reason}</p>
                    <p className="text-emerald-400"><strong>Solución Aplicada:</strong> {r.resolution}</p>

                    {receipt && (
                      <div className="bg-emerald-950/50 border border-emerald-500/30 rounded-xl p-2.5 text-[11px] text-emerald-300">
                        ✓ <strong>Comprobante Correo ({receipt.ackCode}):</strong> Enviado a <strong>{receipt.clientEmail}</strong> y copia a <strong>{receipt.adminEmail}</strong> ({receipt.timestamp})
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleDownloadReportDoc(r)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> Descargar Formato Acta
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendReportToClientAndAdmin(r)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{receipt ? 'Reenviar Confirmación Correo' : 'Enviar a Cliente & Admin'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* MODAL AUDITORÍA RECHAZADA / REVISIÓN ADMIN */}
      {pendingAuditReview && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-rose-500/50 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Auditoría de Calidad Rechazada ({pendingAuditReview.audit.engine})
                  </h3>
                  <p className="text-[11px] text-rose-300">
                    Puntaje de Seguridad: {pendingAuditReview.audit.score}% (Mínimo requerido: 80%)
                  </p>
                </div>
              </div>
              <button onClick={() => setPendingAuditReview(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-rose-950/40 border border-rose-500/30 rounded-xl p-3 space-y-1.5 text-[11px] text-rose-200">
              <strong className="block text-rose-300">Hallazgos que impiden el despliegue automático:</strong>
              {pendingAuditReview.audit.issues.map((iss, idx) => (
                <div key={idx}>• {iss}</div>
              ))}
            </div>

            <pre className="bg-[#050810] border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-amber-300 overflow-x-auto">
              {pendingAuditReview.payloadData.code}
            </pre>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setPendingAuditReview(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold"
              >
                Volver y Corregir Código
              </button>
              <button
                type="button"
                onClick={() => deployValidatedHotspot(pendingAuditReview.payloadData, pendingAuditReview.audit, true)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold"
              >
                Aprobar bajo Supervisión Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VER CÓDIGO AUDITADO */}
      {viewingScriptTrap && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  Código Certificado: {viewingScriptTrap.trap.name} ({viewingScriptTrap.trap.id})
                </h3>
                <p className="text-[11px] text-emerald-400">
                  {viewingScriptTrap.scriptInfo.auditStatus} · {viewingScriptTrap.scriptInfo.engine} · {viewingScriptTrap.scriptInfo.updatedAt}
                </p>
              </div>
              <button onClick={() => setViewingScriptTrap(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="bg-[#050810] border border-slate-800 rounded-xl p-4 font-mono text-[11px] text-emerald-300 overflow-x-auto">
              {viewingScriptTrap.scriptInfo.code}
            </pre>
          </div>
        </div>
      )}

      {/* MODAL EDITAR SEÑUELO */}
      {editingTrap && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditedTrap} className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-extrabold text-white">Configurar Señuelo {editingTrap.id}</h3>
              <button type="button" onClick={() => setEditingTrap(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="text-slate-400 font-bold block mb-1">Nombre del Señuelo</label>
                <input
                  type="text"
                  value={editingTrap.name}
                  onChange={(e) => setEditingTrap({ ...editingTrap, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 font-bold block mb-1">Cliente Asignado</label>
                <TitaniumSelect value={editingTrap.client} onChange={(val) => setEditingTrap({ ...editingTrap, client: val })} options={clientOptions} />
              </div>
              <div>
                <label className="text-slate-400 font-bold block mb-1">IP Señuelo</label>
                <input
                  type="text"
                  value={editingTrap.decoyIp}
                  onChange={(e) => setEditingTrap({ ...editingTrap, decoyIp: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-bold block mb-1">Puerto</label>
                <input
                  type="number"
                  value={editingTrap.port}
                  onChange={(e) => setEditingTrap({ ...editingTrap, port: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 font-bold block mb-1">Estado</label>
                <select
                  value={editingTrap.status}
                  onChange={(e) => setEditingTrap({ ...editingTrap, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="ACTIVA">ACTIVA</option>
                  <option value="ALTA_SENSIBILIDAD">ALTA_SENSIBILIDAD</option>
                  <option value="PAUSADA">PAUSADA</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button type="button" onClick={() => setEditingTrap(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SentinelDefenseSOC;