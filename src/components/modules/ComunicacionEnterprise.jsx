// src/components/modules/ComunicacionEnterprise.jsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Send, Search, Paperclip, CheckCheck, ShieldAlert,
  Inbox, Plus, FileText, UserCheck, Building2,
  PanelLeftClose, PanelLeftOpen, X, Image as ImageIcon, UserPlus,
  Users, Palette, FolderKanban
} from 'lucide-react';
import { TitaniumSelect } from '../ui/TitaniumSelect';
import { useEwbStore } from '../../context/EwbStoreContext';
import { titaniumApi } from '../../services/titaniumApi';

const CHAT_WALLPAPERS = [
  {
    id: 'slate',
    label: 'Noche NOC',
    bgStyle: {
      background: 'radial-gradient(rgba(56, 189, 248, 0.14) 1px, transparent 1px), #0b1120',
      backgroundSize: '18px 18px'
    },
    isLight: false
  },
  {
    id: 'cyber',
    label: 'Matriz Azul',
    bgStyle: {
      background: 'radial-gradient(rgba(14, 165, 233, 0.22) 1px, transparent 1px), linear-gradient(135deg, #061329 0%, #0c2d5e 55%, #071936 100%)',
      backgroundSize: '18px 18px, 100% 100%'
    },
    isLight: false
  },
  {
    id: 'emerald',
    label: 'Bóveda Verde',
    bgStyle: {
      background: 'radial-gradient(rgba(16, 185, 129, 0.22) 1px, transparent 1px), linear-gradient(135deg, #051c16 0%, #083b2e 55%, #051c18 100%)',
      backgroundSize: '18px 18px, 100% 100%'
    },
    isLight: false
  },
  {
    id: 'purple',
    label: 'Núcleo SOC',
    bgStyle: {
      background: 'radial-gradient(rgba(192, 132, 252, 0.22) 1px, transparent 1px), linear-gradient(135deg, #160929 0%, #311259 55%, #190a2e 100%)',
      backgroundSize: '18px 18px, 100% 100%'
    },
    isLight: false
  },
  {
    id: 'arctic_grid',
    label: 'Papel Claro',
    bgStyle: {
      background: 'radial-gradient(rgba(2, 132, 199, 0.2) 1px, transparent 1px), linear-gradient(135deg, #f8fafc 0%, #e0f2fe 100%)',
      backgroundSize: '18px 18px, 100% 100%'
    },
    isLight: true
  }
];

function useSyncedUserProfile() {
  const [userProfile, setUserProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('titanium_user_profile_v1') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const handleSync = (e) => {
      if (e.detail) {
        setUserProfile(e.detail);
      } else {
        try {
          setUserProfile(JSON.parse(localStorage.getItem('titanium_user_profile_v1') || '{}'));
        } catch {}
      }
    };
    window.addEventListener('titanium_profile_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('titanium_profile_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  return userProfile;
}

const INITIAL_CHAT_HISTORY = {
  'EMP-001': [
    { id: 1, sender: 'Sistema Titanium', time: '08:00 AM', text: 'Meta diaria de tareas al 96%. Bono Extra activo para el corte.', attachments: [] },
    { id: 2, sender: 'Wellington Pérez', time: '09:15 AM', text: 'Recibido. Ya validé los nodos BGP del Banco BHD y subí el acta.', attachments: [{ name: 'Acta_BGP_BHD.pdf', isImage: false }] }
  ],
  'EMP-002': [
    { id: 1, sender: 'Sistema Titanium', time: '08:30 AM', text: 'Cumplimiento actual: 84% (Sobre el umbral mínimo del 80%).', attachments: [] },
    { id: 2, sender: 'David Ulloa', time: '10:05 AM', text: 'En ruta a la troncal norte para completar el empalme N2.', attachments: [] }
  ],
  'EMP-003': [
    { id: 1, sender: 'Alerta Nómina 80%', time: '09:00 AM', text: 'Tu cumplimiento está en 72%. Necesitas completar 2 entregables hoy para habilitar tu factura.', attachments: [] },
    { id: 2, sender: 'Joana Rosario', time: '09:42 AM', text: 'Enterada, ya estoy cerrando las propuestas pendientes con Clínica Abreu.', attachments: [] }
  ]
};

const INITIAL_EMAILS = [
  {
    id: 'MAIL-101',
    category: 'NOMINA_80',
    priority: 'Crítica',
    stage: 'Nómina / Corte',
    relatedEntity: 'Joana Rosario · Comercial',
    from: 'Sentinel SOAR <soar@titanium.do>',
    to: 'joana.rosario@titanium.do',
    recipientsList: ['Joana Rosario <joana.rosario@titanium.do>'],
    subject: 'Aviso Automático: Umbral de Cumplimiento 80% · Revisión de Corte',
    date: 'Hoy 08:30 AM',
    body: 'Estimada Joana Rosario,\n\nNuestro motor de auditoría operativa registra un 72% de cumplimiento en tus tareas asignadas para el ciclo actual. Recuerda que para liberar la factura de pago del día 30 se requiere alcanzar al menos el 80%.',
    attachments: [{ name: 'Reporte_Cumplimiento_Nov2026.pdf', isImage: false }]
  },
  {
    id: 'MAIL-102',
    category: 'CLIENTES',
    priority: 'Alta',
    stage: 'Auditoría',
    relatedEntity: 'Banco BHD León · Equipo Fibra',
    from: 'Gerencia TI BHD <infraestructura@bhd.com.do>',
    to: 'operaciones@titanium.do',
    recipientsList: ['Equipo Ciberseguridad & Redes'],
    subject: 'Confirmación de ventana de mantenimiento Fibra Troncal',
    date: 'Ayer 05:10 PM',
    body: 'Equipo Titanium,\n\nConfirmamos autorización de acceso al NOC principal este viernes de 10:00 PM a 02:00 AM para las pruebas de conmutación BGP redundante.',
    attachments: [{ name: 'Permiso_Acceso_NOC_BHD.pdf', isImage: false }]
  }
];

export const MiniWhatsappPanel = ({ employees = [], externalMessages = [] }) => {
  const userProfile = useSyncedUserProfile();

  const [extraContacts, setExtraContacts] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_chat_contacts_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [chatGroups, setChatGroups] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_chat_groups_v1');
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: 'GRP-TI',
              name: 'Grupo TI & Ciberseguridad',
              isGroup: true,
              members: ['EMP-001', 'EMP-002'],
              role: 'Grupo Operativo · 2 miembros',
              phone: 'Canal Encriptado TI'
            }
          ];
    } catch {
      return [];
    }
  });

  const [wallpaperId, setWallpaperId] = useState(() => {
    return localStorage.getItem('titanium_chat_wallpaper_v1') || 'slate';
  });
  const [showWallpapers, setShowWallpapers] = useState(false);

  const [unreadMap, setUnreadMap] = useState({
    'EMP-002': 1,
    'EMP-003': 2
  });

  const allContacts = useMemo(
    () => [...chatGroups, ...employees, ...extraContacts],
    [chatGroups, employees, extraContacts]
  );

  const [selectedEmpId, setSelectedEmpId] = useState(allContacts[0]?.id || 'EMP-001');
  const [chatSearch, setChatSearch] = useState('');
  const [messagesByEmp, setMessagesByEmp] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_chat_history_v1');
      return saved ? JSON.parse(saved) : INITIAL_CHAT_HISTORY;
    } catch {
      return INITIAL_CHAT_HISTORY;
    }
  });

  const [draftText, setDraftText] = useState('');
  const [chatPendingFiles, setChatPendingFiles] = useState([]);

  const [addContactOpen, setAddContactOpen] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactAvatar, setNewContactAvatar] = useState('');

  const [addGroupOpen, setAddGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState([]);

  const chatScrollContainerRef = useRef(null);
  const chatFileInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem('titanium_chat_history_v1', JSON.stringify(messagesByEmp));
    } catch {}
  }, [messagesByEmp]);

  useEffect(() => {
    try {
      localStorage.setItem('titanium_chat_contacts_v1', JSON.stringify(extraContacts));
    } catch {}
  }, [extraContacts]);

  useEffect(() => {
    try {
      localStorage.setItem('titanium_chat_groups_v1', JSON.stringify(chatGroups));
    } catch {}
  }, [chatGroups]);

  useEffect(() => {
    try {
      localStorage.setItem('titanium_chat_wallpaper_v1', wallpaperId);
    } catch {}
  }, [wallpaperId]);

  const visibleEmployees = useMemo(() => {
    const filtered = allContacts.filter(
      (e) =>
        e.name.toLowerCase().includes(chatSearch.toLowerCase()) ||
        (e.role || '').toLowerCase().includes(chatSearch.toLowerCase()) ||
        (e.phone || '').toLowerCase().includes(chatSearch.toLowerCase())
    );
    return [...filtered].sort((a, b) => {
      const threadA = [...(messagesByEmp[a.id] || []), ...externalMessages.filter((m) => m.targetId === a.id)];
      const threadB = [...(messagesByEmp[b.id] || []), ...externalMessages.filter((m) => m.targetId === b.id)];
      const lastIdA = Number(threadA[threadA.length - 1]?.id || 0);
      const lastIdB = Number(threadB[threadB.length - 1]?.id || 0);
      return lastIdB - lastIdA;
    });
  }, [allContacts, chatSearch, messagesByEmp, externalMessages]);

  const activeEmp = allContacts.find((e) => e.id === selectedEmpId) || allContacts[0];
  const baseThread = messagesByEmp[activeEmp?.id] || [];
  const injectedThread = externalMessages.filter((m) => m.targetId === activeEmp?.id);
  const currentThread = [...baseThread, ...injectedThread];

  useEffect(() => {
    const el = chatScrollContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [currentThread.length, activeEmp?.id]);

  const handleSelectChat = (id) => {
    setSelectedEmpId(id);
    setUnreadMap((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleAddContact = (e) => {
    e.preventDefault();
    if (!newContactName.trim()) return;
    const created = {
      id: `CONT-${Date.now().toString().slice(-4)}`,
      name: newContactName.trim(),
      role: newContactRole.trim() || 'Contacto Externo / Cliente',
      phone: newContactPhone.trim() || '+1 (809) 555-0000',
      avatarUrl: newContactAvatar.trim() || '',
      department: 'Externo / Operaciones'
    };
    setExtraContacts((prev) => [...prev, created]);
    setSelectedEmpId(created.id);
    setNewContactName('');
    setNewContactRole('');
    setNewContactPhone('');
    setNewContactAvatar('');
    setAddContactOpen(false);
  };

  const handleCreateGroup = (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const createdGroup = {
      id: `GRP-${Date.now().toString().slice(-4)}`,
      name: newGroupName.trim(),
      isGroup: true,
      members: newGroupMembers,
      role: `Grupo (${newGroupMembers.length} miembros)`,
      phone: 'Canal Grupal Titanium'
    };
    setChatGroups((prev) => [createdGroup, ...prev]);
    setSelectedEmpId(createdGroup.id);
    setMessagesByEmp((prev) => ({
      ...prev,
      [createdGroup.id]: [
        {
          id: Date.now(),
          sender: 'Sistema Titanium',
          time: 'Ahora',
          text: `Grupo "${createdGroup.name}" creado con ${newGroupMembers.length} integrante(s).`,
          attachments: []
        }
      ]
    }));
    setNewGroupName('');
    setNewGroupMembers([]);
    setAddGroupOpen(false);
  };

  const handleChatFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const mapped = files.map((f) => ({
      name: f.name,
      isImage: f.type.startsWith('image/'),
      url: URL.createObjectURL(f)
    }));
    setChatPendingFiles((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const dispatchAutoEmailCopy = (targetContact, subjectText, bodyText, categoryTag = 'NOMINA_80') => {
    try {
      const savedMails = JSON.parse(localStorage.getItem('titanium_crm_emails_v1') || '[]');
      const targetEmail =
        targetContact.email ||
        `${targetContact.name.toLowerCase().replace(/\s+/g, '.')}@titanium.do`;
      const newMail = {
        id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
        category: categoryTag,
        priority: 'Alta',
        stage: 'Entregado',
        relatedEntity: `${targetContact.name} · Copia Automática Chat`,
        from: `${userProfile.name || 'Administración Titanium'} <${userProfile.email || 'admin@titanium.do'}>`,
        to: `${targetContact.name} <${targetEmail}>`,
        recipientsList: [`${targetContact.name} <${targetEmail}>`],
        subject: subjectText,
        date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
        body: bodyText,
        attachments: []
      };
      localStorage.setItem('titanium_crm_emails_v1', JSON.stringify([newMail, ...savedMails]));
    } catch {}
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if ((!draftText.trim() && chatPendingFiles.length === 0) || !activeEmp) return;
    const textToSend = draftText || 'Archivo adjunto enviado.';
    const newMsg = {
      id: Date.now(),
      sender: 'Administración (Tú)',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: textToSend,
      attachments: chatPendingFiles
    };
    setMessagesByEmp((prev) => ({
      ...prev,
      [activeEmp.id]: [...(prev[activeEmp.id] || []), newMsg]
    }));

    if (
      textToSend.toLowerCase().includes('nómina') ||
      textToSend.toLowerCase().includes('pago') ||
      textToSend.toLowerCase().includes('entregables')
    ) {
      dispatchAutoEmailCopy(
        activeEmp,
        `Notificación Oficial Titanium · ${activeEmp.name}`,
        textToSend,
        'NOMINA_80'
      );
    }

    setDraftText('');
    setChatPendingFiles([]);
  };

  const activeWallpaper = CHAT_WALLPAPERS.find((w) => w.id === wallpaperId) || CHAT_WALLPAPERS[0];

  return (
    <div className="px-4 pt-3 pb-14 overflow-hidden">
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl h-[calc(100vh-265px)] min-h-[400px]">
        {/* Lista de Contactos y Grupos */}
        <div className="md:col-span-4 border-r border-slate-800 bg-slate-950/85 flex flex-col h-full overflow-hidden">
          <div className="p-3.5 border-b border-slate-800 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-slate-800 border border-emerald-500/40 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden shrink-0">
                  {userProfile.avatarUrl ? (
                    <img src={userProfile.avatarUrl} alt="Perfil" className="w-full h-full object-cover" />
                  ) : (
                    <span>{userProfile.initials || 'WN'}</span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Chat Operativo</span>
                </h3>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAddGroupOpen((v) => !v);
                    setAddContactOpen(false);
                  }}
                  className="text-[10px] font-bold text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 px-2 py-1 rounded-lg flex items-center gap-1"
                  title="Crear grupo de trabajo"
                >
                  <Users className="w-3 h-3" /> + Grupo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddContactOpen((v) => !v);
                    setAddGroupOpen(false);
                  }}
                  className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 px-2 py-1 rounded-lg flex items-center gap-1"
                  title="Agregar contacto"
                >
                  <UserPlus className="w-3 h-3" /> + Contacto
                </button>
              </div>
            </div>

            {addGroupOpen && (
              <form onSubmit={handleCreateGroup} className="p-2.5 bg-slate-900 border border-sky-500/40 rounded-xl space-y-2 text-xs">
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Nombre del grupo (ej. Equipo Completo, TI)..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                />
                <div className="max-h-28 overflow-y-auto space-y-1 bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] text-slate-400">Integrantes ({newGroupMembers.length}):</span>
                    <button
                      type="button"
                      onClick={() => setNewGroupMembers(employees.map((e) => e.id))}
                      className="text-[10px] font-bold text-sky-400 hover:underline"
                    >
                      Seleccionar todos ({employees.length})
                    </button>
                  </div>
                  {employees.map((emp) => {
                    const checked = newGroupMembers.includes(emp.id);
                    return (
                      <label key={emp.id} className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewGroupMembers((prev) =>
                              checked ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]
                            )
                          }
                          className="accent-sky-500"
                        />
                        <span>{emp.name} ({emp.department})</span>
                      </label>
                    );
                  })}
                </div>
                <button type="submit" className="w-full py-1.5 rounded-lg bg-sky-500 text-slate-950 font-extrabold">
                  Crear Grupo Ahora
                </button>
              </form>
            )}

            {addContactOpen && (
              <form onSubmit={handleAddContact} className="p-2.5 bg-slate-900 border border-slate-700 rounded-xl space-y-2 text-xs">
                <input
                  type="text"
                  required
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Nombre del contacto *"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    placeholder="Teléfono"
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white font-mono"
                  />
                  <input
                    type="text"
                    value={newContactRole}
                    onChange={(e) => setNewContactRole(e.target.value)}
                    placeholder="Empresa / Rol"
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-white"
                  />
                </div>
                <input
                  type="url"
                  value={newContactAvatar}
                  onChange={(e) => setNewContactAvatar(e.target.value)}
                  placeholder="URL foto de perfil (opcional)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-white text-[11px]"
                />
                <button type="submit" className="w-full py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-extrabold">
                  Guardar en Agenda
                </button>
              </form>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                placeholder="Buscar persona, grupo o teléfono..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {visibleEmployees.map((emp) => {
              const isSelected = emp.id === activeEmp?.id;
              const thread = [...(messagesByEmp[emp.id] || []), ...externalMessages.filter((m) => m.targetId === emp.id)];
              const lastMsg = thread[thread.length - 1];
              const unreadCount = unreadMap[emp.id] || 0;

              return (
                <button
                  key={emp.id}
                  onClick={() => handleSelectChat(emp.id)}
                  className={`w-full p-3.5 text-left flex items-center justify-between gap-2.5 transition ${
                    isSelected ? 'bg-emerald-500/15 border-l-4 border-emerald-400' : 'hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {emp.avatarUrl ? (
                      <img src={emp.avatarUrl} alt={emp.name} className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0" />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 ${
                          emp.isGroup
                            ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                            : 'bg-slate-800 border-slate-700 text-sky-400'
                        }`}
                      >
                        {emp.isGroup ? <Users className="w-4 h-4" /> : emp.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{emp.name}</p>
                      <p className="text-[10px] font-mono text-sky-400/90 truncate">{emp.phone || emp.role}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {lastMsg ? lastMsg.text : emp.role}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[9px] text-slate-500">{lastMsg?.time || ''}</span>
                    <div className="flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[9px]" title="Total mensajes en hilo">
                        {thread.length} msj
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold text-[10px]">
                          +{unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hilo de Mensajes con Fondo CSS Puro Persistente */}
        <div
          className="md:col-span-8 flex flex-col h-full overflow-hidden transition-all duration-300"
          style={activeWallpaper.bgStyle}
        >
          {activeEmp && (
            <>
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5">
                  {activeEmp.avatarUrl ? (
                    <img src={activeEmp.avatarUrl} alt={activeEmp.name} className="w-8 h-8 rounded-full object-cover border border-slate-700" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-emerald-300">
                      {activeEmp.isGroup ? <Users className="w-4 h-4" /> : activeEmp.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-white">{activeEmp.name}</h4>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {activeEmp.phone || 'Canal Interno'} · {activeEmp.department || activeEmp.role}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 relative">
                  <button
                    type="button"
                    onClick={() => setShowWallpapers((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-semibold hover:bg-slate-700 flex items-center gap-1"
                    title="Cambiar fondo de pantalla del chat"
                  >
                    <Palette className="w-3.5 h-3.5 text-sky-400" /> Fondo
                  </button>

                  {showWallpapers && (
                    <div className="absolute right-0 top-9 z-20 bg-slate-900 border border-slate-700 rounded-xl p-2 shadow-2xl flex flex-wrap gap-1.5 min-w-[270px]">
                      {CHAT_WALLPAPERS.map((wp) => (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => {
                            setWallpaperId(wp.id);
                            setShowWallpapers(false);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                            wallpaperId === wp.id
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {wp.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setDraftText('Recordatorio operativo: Por favor actualiza tus entregables antes del corte de las 5:00 PM.')}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-semibold hover:bg-amber-500/25"
                  >
                    + Aviso Meta
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftText('Tu comprobante de nómina ha sido aprobado y archivado en tu bóveda Drive.')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold hover:bg-emerald-500/25"
                  >
                    + Confirmar Pago
                  </button>
                </div>
              </div>

              <div ref={chatScrollContainerRef} className="flex-1 p-5 overflow-y-auto space-y-3">
                {currentThread.map((msg) => {
                  const isAdmin = msg.sender.includes('Administración') || msg.sender.includes('Sistema');
                  return (
                    <div key={msg.id} className={`flex items-end gap-2 max-w-[82%] ${isAdmin ? 'ml-auto flex-row-reverse' : ''}`}>
                      {isAdmin && (
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-emerald-500/40 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden shrink-0 mb-4">
                          {userProfile.avatarUrl ? (
                            <img src={userProfile.avatarUrl} alt="Tú" className="w-full h-full object-cover" />
                          ) : (
                            <span>{userProfile.initials || 'WN'}</span>
                          )}
                        </div>
                      )}

                      <div className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                        <span
                          className="text-[10px] mb-1 font-semibold"
                          style={{ color: activeWallpaper.isLight ? '#334155' : '#94a3b8' }}
                        >
                          {isAdmin && userProfile.name ? `${userProfile.name} (Tú)` : msg.sender} · {msg.time}
                        </span>
                        <div
                          className="px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow break-words space-y-2 border"
                          style={
                            isAdmin
                              ? {
                                  backgroundColor: activeWallpaper.isLight ? '#059669' : 'rgba(16, 185, 129, 0.25)',
                                  borderColor: activeWallpaper.isLight ? '#047857' : 'rgba(16, 185, 129, 0.45)',
                                  color: '#ffffff',
                                  borderBottomRightRadius: '2px'
                                }
                              : {
                                  backgroundColor: activeWallpaper.isLight ? '#ffffff' : 'rgba(30, 41, 59, 0.95)',
                                  borderColor: activeWallpaper.isLight ? '#cbd5e1' : '#334155',
                                  color: activeWallpaper.isLight ? '#0f172a' : '#e2e8f0',
                                  borderBottomLeftRadius: '2px'
                                }
                          }
                        >
                          <p>{msg.text}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {msg.attachments.map((att, idx) =>
                                att.isImage && att.url ? (
                                  <img key={idx} src={att.url} alt={att.name} className="max-h-40 rounded-lg border border-slate-700 object-cover" />
                                ) : (
                                  <div key={idx} className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 flex items-center gap-1.5 text-[11px] text-sky-300">
                                    <FileText className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{att.name}</span>
                                  </div>
                                )
                              )}
                            </div>
                          )}
                        </div>
                        {isAdmin && (
                          <span
                            className="text-[10px] flex items-center gap-1 mt-0.5 font-semibold"
                            style={{ color: activeWallpaper.isLight ? '#059669' : '#34d399' }}
                          >
                            <CheckCheck className="w-3 h-3" /> Guardado en bitácora
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {chatPendingFiles.length > 0 && (
                <div className="px-3 py-2 bg-slate-950 border-t border-slate-800 flex flex-wrap gap-2 shrink-0">
                  {chatPendingFiles.map((f, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/40 text-[11px] text-emerald-300 flex items-center gap-1.5">
                      {f.isImage ? <ImageIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                      <span className="max-w-[140px] truncate">{f.name}</span>
                      <button type="button" onClick={() => setChatPendingFiles((prev) => prev.filter((_, idx) => idx !== i))}>
                        <X className="w-3 h-3 text-slate-400 hover:text-white" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendMessage} className="p-3.5 mb-2 border-t border-slate-800 bg-slate-950/95 flex items-center gap-2 shrink-0">
                <input
                  ref={chatFileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xlsx,.csv,.zip"
                  onChange={handleChatFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => chatFileInputRef.current?.click()}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                  title="Subir foto o documento"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`Escribir mensaje a ${activeEmp.name}...`}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
                >
                  <span>Enviar</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const CorreoCrmPanel = ({ employees = [], externalEmails = [] }) => {
  const { clients = [] } = useEwbStore();
  const userProfile = useSyncedUserProfile();

  const [emails, setEmails] = useState(() => {
    try {
      const saved = localStorage.getItem('titanium_crm_emails_v1');
      return saved ? JSON.parse(saved) : INITIAL_EMAILS;
    } catch {
      return INITIAL_EMAILS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_crm_emails_v1', JSON.stringify(emails));
    } catch {}
  }, [emails]);

  // Bandeja del Portal del Cliente EWB: leads (Discovery) + mensajes de clientes.
  const [portalMails, setPortalMails] = useState([]);
  useEffect(() => {
    const token = localStorage.getItem('titanium_jwt_token');
    if (!token) return undefined;
    let alive = true;
    const pull = () =>
      titaniumApi.staffPortalInbox(token)
        .then((r) => alive && setPortalMails(r.mails || []))
        .catch(() => {});
    pull();
    const timer = setInterval(pull, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const allEmails = useMemo(
    () => [...portalMails, ...externalEmails, ...emails],
    [portalMails, externalEmails, emails]
  );
  const [folder, setFolder] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [selectedMailId, setSelectedMailId] = useState('MAIL-101');
  const [isComposing, setIsComposing] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [manualToInput, setManualToInput] = useState('');
  const [recipientPickerOpen, setRecipientPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState('EMPLEADOS');
  const [pickerDeptFilter, setPickerDeptFilter] = useState('ALL');

  const [composeSubject, setComposeSubject] = useState('');
  const [composePriority, setComposePriority] = useState('Alta');
  const [composeStage, setComposeStage] = useState('En Revisión');
  const [composeBody, setComposeBody] = useState('');
  const [composeAttachments, setComposeAttachments] = useState([]);
  const mailFileInputRef = useRef(null);

  const departmentsList = useMemo(() => {
    const set = new Set(employees.map((e) => e.department).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [employees]);

  const toggleRecipient = (recObj) => {
    setSelectedRecipients((prev) => {
      const exists = prev.some((r) => r.email === recObj.email);
      if (exists) return prev.filter((r) => r.email !== recObj.email);
      return [...prev, recObj];
    });
  };

  const handleSelectDepartmentGroup = (dept) => {
    const deptEmployees = employees.filter((e) => dept === 'ALL' || e.department === dept);
    setSelectedRecipients((prev) => {
      const map = new Map(prev.map((item) => [item.email, item]));
      deptEmployees.forEach((e) => {
        const email = e.email || `${e.name.toLowerCase().replace(/\s+/g, '.')}@titanium.do`;
        map.set(email, { label: `${e.name} (${e.department})`, email });
      });
      return Array.from(map.values());
    });
  };

  const filteredEmails = useMemo(() => {
    return allEmails.filter((m) => {
      if (folder !== 'ALL' && m.category !== folder) return false;
      if (priorityFilter !== 'ALL' && m.priority !== priorityFilter) return false;
      if (stageFilter !== 'ALL' && m.stage !== stageFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          m.subject.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          (m.relatedEntity || '').toLowerCase().includes(q) ||
          m.from.toLowerCase().includes(q) ||
          (m.to || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [allEmails, folder, priorityFilter, stageFilter, searchQuery]);

  const activeMail = filteredEmails.find((m) => m.id === selectedMailId) || filteredEmails[0] || allEmails[0];

  // Resolver foto o iniciales del REMITENTE del correo seleccionado (no del usuario logueado)
  const senderVisual = useMemo(() => {
    if (!activeMail) return { name: 'Sistema', initials: 'ST', avatarUrl: '' };
    const cleanSender = activeMail.from.split('<')[0].trim() || 'Remitente';
    const senderEmail = (activeMail.from.match(/<([^>]+)>/)?.[1] || '').toLowerCase();

    // Si fui yo quien lo envió, mostrar mi foto; si fue otro, buscar su avatar en empleados o sacar sus iniciales
    if (senderEmail && userProfile.email && senderEmail === userProfile.email.toLowerCase()) {
      return {
        name: userProfile.name || cleanSender,
        initials: userProfile.initials || 'WN',
        avatarUrl: userProfile.avatarUrl || ''
      };
    }

    const matchedEmp = employees.find(
      (e) =>
        (e.email && e.email.toLowerCase() === senderEmail) ||
        cleanSender.toLowerCase().includes(e.name.toLowerCase())
    );

    const initials = cleanSender
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'RM';

    return {
      name: cleanSender,
      initials,
      avatarUrl: matchedEmp?.avatarUrl || ''
    };
  }, [activeMail, employees, userProfile]);

  const handleMailFileAttach = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const mapped = files.map((f) => ({
      name: f.name,
      isImage: f.type.startsWith('image/'),
      url: URL.createObjectURL(f)
    }));
    setComposeAttachments((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const handleSendEmail = (e) => {
    e.preventDefault();
    if (!composeSubject.trim()) return;

    const recipientsCombined = [...selectedRecipients];
    if (manualToInput.trim()) {
      recipientsCombined.push({ label: manualToInput.trim(), email: manualToInput.trim() });
    }
    if (recipientsCombined.length === 0) {
      recipientsCombined.push({ label: 'Equipo Operaciones', email: 'operaciones@titanium.do' });
    }

    const created = {
      id: `MAIL-${Math.floor(200 + Math.random() * 700)}`,
      category: folder === 'ALL' ? 'CLIENTES' : folder,
      priority: composePriority,
      stage: composeStage,
      relatedEntity: recipientsCombined.map((r) => r.label).join(', '),
      from: `${userProfile.name || 'Administración Titanium'} <${userProfile.email || 'admin@titanium.do'}>`,
      to: recipientsCombined.map((r) => `${r.label} <${r.email}>`).join(', '),
      recipientsList: recipientsCombined.map((r) => `${r.label} <${r.email}>`),
      subject: composeSubject.trim(),
      date: 'Ahora mismo',
      body: composeBody.trim() || 'Comunicación corporativa enviada desde Titanium Core CRM.',
      attachments: composeAttachments
    };

    setEmails((prev) => [created, ...prev]);
    setSelectedMailId(created.id);
    setComposeSubject('');
    setComposeBody('');
    setComposeAttachments([]);
    setSelectedRecipients([]);
    setManualToInput('');
    setRecipientPickerOpen(false);
    setIsComposing(false);
  };

  return (
    <div className="px-4 pt-3 pb-14 overflow-hidden">
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl overflow-hidden flex flex-col lg:flex-row shadow-2xl h-[calc(100vh-265px)] min-h-[420px]">
        {/* Carpetas CRM (Colapsable) */}
        <div
          className={`border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/90 flex flex-col justify-between transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? 'lg:w-16 p-2.5 items-center' : 'lg:w-64 p-3.5'
          }`}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-1.5">
              {!sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => setIsComposing(true)}
                  className="flex-1 py-2 px-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/20 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Redactar Correo</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSidebarCollapsed((v) => !v)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
                title={sidebarCollapsed ? 'Expandir carpetas' : 'Contraer panel'}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>

            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => {
                  setSidebarCollapsed(false);
                  setIsComposing(true);
                }}
                className="w-full p-2 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl flex items-center justify-center"
                title="Redactar Correo"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}

            <nav className="space-y-1 text-xs">
              {[
                { id: 'ALL', label: 'Bandeja Unificada', icon: Inbox, count: allEmails.length },
                { id: 'NOMINA_80', label: 'Alertas Nómina 80%', icon: UserCheck, count: allEmails.filter((e) => e.category === 'NOMINA_80').length },
                { id: 'CLIENTES', label: 'Clientes & SLA', icon: Building2, count: allEmails.filter((e) => e.category === 'CLIENTES').length },
                { id: 'PROTOCOLOS', label: 'Incidentes SOC', icon: ShieldAlert, count: allEmails.filter((e) => e.category === 'PROTOCOLOS').length }
              ].map((item) => {
                const Icon = item.icon;
                const active = folder === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFolder(item.id);
                      setIsComposing(false);
                    }}
                    title={item.label}
                    className={`w-full px-2.5 py-2 rounded-xl flex items-center ${
                      sidebarCollapsed ? 'justify-center' : 'justify-between'
                    } transition ${
                      active
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!sidebarCollapsed && (
                      <span className="text-[10px] font-mono bg-slate-900 px-1.5 py-0.5 rounded">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Tu cuenta abajo a la izquierda (única vez que sale tu avatar en Correo) */}
          {!sidebarCollapsed && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-[11px] text-slate-300 flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-sky-500/40 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden shrink-0">
                {userProfile.avatarUrl ? (
                  <img src={userProfile.avatarUrl} alt="Perfil" className="w-full h-full object-cover" />
                ) : (
                  <span>{userProfile.initials || 'WN'}</span>
                )}
              </div>
              <div className="min-w-0">
                <strong className="text-white block truncate">{userProfile.name || 'Wellington Núñez'}</strong>
                <span className="text-[10px] text-slate-400 block truncate">{userProfile.email || 'w.nunez@titaniumcore.do'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Lista de Correos + Buscador + Filtros */}
        <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/60 flex flex-col h-full overflow-hidden shrink-0">
          <div className="p-3 border-b border-slate-800 space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar asunto, persona o cliente..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <TitaniumSelect
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={[
                  { value: 'ALL', label: 'Prioridad: Todas' },
                  { value: 'Crítica', label: 'Crítica' },
                  { value: 'Alta', label: 'Alta' },
                  { value: 'Normal', label: 'Normal' }
                ]}
              />
              <TitaniumSelect
                value={stageFilter}
                onChange={setStageFilter}
                options={[
                  { value: 'ALL', label: 'Etapa: Todas' },
                  { value: 'Nómina / Corte', label: 'Nómina / Corte' },
                  { value: 'En Revisión', label: 'En Revisión' },
                  { value: 'Auditoría', label: 'Auditoría' },
                  { value: 'Entregado', label: 'Entregado' }
                ]}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredEmails.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No hay correos que coincidan con los filtros seleccionados.
              </div>
            ) : (
              filteredEmails.map((mail) => (
                <button
                  key={mail.id}
                  type="button"
                  onClick={() => {
                    setSelectedMailId(mail.id);
                    setIsComposing(false);
                  }}
                  className={`w-full p-3.5 text-left transition space-y-1 ${
                    activeMail?.id === mail.id && !isComposing ? 'bg-sky-500/15 border-l-4 border-sky-400' : 'hover:bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        mail.priority === 'Crítica'
                          ? 'bg-rose-500/20 text-rose-300'
                          : mail.priority === 'Alta'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {mail.priority}
                    </span>
                    <span className="text-[10px] text-slate-500">{mail.date}</span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{mail.subject}</h4>
                  <p className="text-[11px] text-sky-400 font-medium truncate">De: {mail.from.split('<')[0].trim()}</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Visor de Lectura (con foto/iniciales del REMITENTE) o Compositor CRM */}
        <div className="flex-1 bg-slate-900/50 p-5 overflow-y-auto flex flex-col">
          {isComposing ? (
            <form onSubmit={handleSendEmail} className="space-y-3 text-xs my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h3 className="text-sm font-bold text-white">Redactar Comunicación Corporativa</h3>
                <button type="button" onClick={() => setIsComposing(false)} className="text-slate-400 hover:text-white">
                  Cancelar
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-300">Para (Empleados, Departamentos o Clientes):</span>
                  <button
                    type="button"
                    onClick={() => setRecipientPickerOpen((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 font-bold text-[11px] flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{recipientPickerOpen ? 'Ocultar Directorio' : 'Elegir del Directorio'}</span>
                  </button>
                </div>

                {selectedRecipients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRecipients.map((r) => (
                      <span key={r.email} className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-200 text-[11px] flex items-center gap-1">
                        <span>{r.label}</span>
                        <button type="button" onClick={() => toggleRecipient(r)}>
                          <X className="w-3 h-3 text-slate-300 hover:text-white" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={manualToInput}
                  onChange={(e) => setManualToInput(e.target.value)}
                  placeholder="O escribe correo manual adicional (ej. auditoria@cliente.do)..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white"
                />

                {recipientPickerOpen && (
                  <div className="p-2.5 bg-slate-900 border border-slate-700 rounded-xl space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2">
                      {['EMPLEADOS', 'DEPARTAMENTOS', 'CLIENTES'].map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setPickerTab(tab)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                            pickerTab === tab ? 'bg-sky-500 text-slate-950' : 'bg-slate-950 text-slate-300'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    {pickerTab === 'EMPLEADOS' && (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        <div className="flex items-center gap-2 pb-1">
                          <span className="text-[10px] text-slate-400">Filtrar Depto:</span>
                          <select
                            value={pickerDeptFilter}
                            onChange={(e) => setPickerDeptFilter(e.target.value)}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-white"
                          >
                            {departmentsList.map((d) => (
                              <option key={d} value={d}>{d === 'ALL' ? 'Todos' : d}</option>
                            ))}
                          </select>
                        </div>
                        {employees
                          .filter((e) => pickerDeptFilter === 'ALL' || e.department === pickerDeptFilter)
                          .map((emp) => {
                            const email = emp.email || `${emp.name.toLowerCase().replace(/\s+/g, '.')}@titanium.do`;
                            const checked = selectedRecipients.some((r) => r.email === email);
                            return (
                              <label key={emp.id} className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800 cursor-pointer">
                                <span className="flex items-center gap-2 text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleRecipient({ label: `${emp.name} (${emp.department})`, email })}
                                    className="accent-sky-500"
                                  />
                                  <span>{emp.name} · <em className="text-slate-400 not-italic">{emp.department}</em></span>
                                </span>
                                <span className="text-[10px] font-mono text-sky-400">{email}</span>
                              </label>
                            );
                          })}
                      </div>
                    )}

                    {pickerTab === 'DEPARTAMENTOS' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {departmentsList
                          .filter((d) => d !== 'ALL')
                          .map((dept) => {
                            const count = employees.filter((e) => e.department === dept).length;
                            return (
                              <button
                                key={dept}
                                type="button"
                                onClick={() => handleSelectDepartmentGroup(dept)}
                                className="p-2 rounded-lg bg-slate-950 hover:bg-sky-500/15 border border-slate-800 text-left flex items-center justify-between"
                              >
                                <span className="font-bold text-white flex items-center gap-1.5">
                                  <FolderKanban className="w-3.5 h-3.5 text-sky-400" /> {dept}
                                </span>
                                <span className="text-[10px] text-sky-300 font-mono">+ {count} pers.</span>
                              </button>
                            );
                          })}
                      </div>
                    )}

                    {pickerTab === 'CLIENTES' && (
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {clients.map((cl) => {
                          const email = `contacto@${cl.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.do`;
                          const checked = selectedRecipients.some((r) => r.email === email);
                          return (
                            <label key={cl.id} className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800 cursor-pointer">
                              <span className="flex items-center gap-2 text-slate-200">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleRecipient({ label: `Cliente: ${cl.name}`, email })}
                                  className="accent-emerald-500"
                                />
                                <span>{cl.name}</span>
                              </span>
                              <span className="text-[10px] font-mono text-emerald-400">{email}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Asunto del correo *"
                  className="md:col-span-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
                <TitaniumSelect
                  value={composePriority}
                  onChange={setComposePriority}
                  options={[
                    { value: 'Crítica', label: 'Prioridad: Crítica' },
                    { value: 'Alta', label: 'Prioridad: Alta' },
                    { value: 'Normal', label: 'Prioridad: Normal' }
                  ]}
                />
                <TitaniumSelect
                  value={composeStage}
                  onChange={setComposeStage}
                  options={[
                    { value: 'Nómina / Corte', label: 'Etapa: Nómina / Corte' },
                    { value: 'En Revisión', label: 'Etapa: En Revisión' },
                    { value: 'Auditoría', label: 'Etapa: Auditoría' },
                    { value: 'Entregado', label: 'Etapa: Entregado' }
                  ]}
                />
              </div>

              <textarea
                rows={4}
                required
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                placeholder="Redacta el comunicado oficial o informe..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-sky-500"
              />

              {composeAttachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {composeAttachments.map((att, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-950 border border-sky-500/40 text-sky-300 flex items-center gap-1.5 text-[11px]">
                      <Paperclip className="w-3 h-3" />
                      <span>{att.name}</span>
                      <button type="button" onClick={() => setComposeAttachments((prev) => prev.filter((_, i) => i !== idx))}>
                        <X className="w-3 h-3 text-slate-400 hover:text-white" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <div>
                  <input
                    ref={mailFileInputRef}
                    type="file"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.xlsx,.csv"
                    onChange={handleMailFileAttach}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => mailFileInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-sky-400" /> Adjuntar Archivo / Imagen
                  </button>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold rounded-xl flex items-center gap-2 transition"
                >
                  <Send className="w-3.5 h-3.5" /> Enviar Correo
                </button>
              </div>
            </form>
          ) : activeMail ? (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {/* Avatar del REMITENTE del mensaje */}
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-sky-500/40 flex items-center justify-center text-xs font-bold text-sky-300 overflow-hidden shrink-0 mt-0.5">
                    {senderVisual.avatarUrl ? (
                      <img src={senderVisual.avatarUrl} alt={senderVisual.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{senderVisual.initials}</span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                        {activeMail.stage}
                      </span>
                      <span className="text-xs text-slate-400">{activeMail.date}</span>
                    </div>
                    <h2 className="text-base font-extrabold text-white">{activeMail.subject}</h2>
                    <p className="text-xs text-slate-400">
                      De: <strong className="text-slate-200">{activeMail.from}</strong>
                    </p>
                    <p className="text-xs text-sky-400">
                      Para: <strong>{activeMail.to || activeMail.relatedEntity}</strong>
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 text-xs text-slate-200 whitespace-pre-line leading-relaxed">
                {activeMail.body}
              </div>

              {activeMail.attachments && activeMail.attachments.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 block">Archivos Adjuntos:</span>
                  <div className="flex flex-wrap gap-2">
                    {activeMail.attachments.map((att, idx) =>
                      att.isImage && att.url ? (
                        <img key={idx} src={att.url} alt={att.name} className="max-h-44 rounded-xl border border-slate-700 object-cover" />
                      ) : (
                        <div key={idx} className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2 text-xs text-sky-300">
                          <FileText className="w-4 h-4" />
                          <span>{att.name}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};