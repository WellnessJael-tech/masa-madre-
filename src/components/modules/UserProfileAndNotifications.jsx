// src/components/modules/UserProfileAndNotifications.jsx
import React, { useState, useEffect } from 'react';
import {
  Bell, Pencil, Camera, Award, FileCheck2, Mail,
  Shield, CheckCheck, X, Plus, Palette
} from 'lucide-react';

const AVAILABLE_THEMES = [
  {
    id: 'theme-obsidian',
    name: 'Obsidian Dark (Original)',
    swatch: 'bg-slate-950 border-emerald-400',
    desc: 'Modo nocturno de alta precisión SOC'
  },
  {
    id: 'theme-arctic',
    name: 'Blanco Suave (Arctic)',
    swatch: 'bg-slate-100 border-sky-500',
    desc: 'Superficie clara limpia para oficina diurna'
  },
  {
    id: 'theme-pastel',
    name: 'Pastel Serenity',
    swatch: 'bg-indigo-100 border-purple-400',
    desc: 'Tonos suaves lavanda y menta de baja fatiga visual'
  },
  {
    id: 'theme-ocean',
    name: 'Azul Profundo (Ocean)',
    swatch: 'bg-blue-950 border-cyan-400',
    desc: 'Tonalidad azul cobalto corporativo'
  },
  {
    id: 'theme-raw',
    name: 'Crudo Industrial (Raw)',
    swatch: 'bg-amber-100 border-orange-500',
    desc: 'Contraste marcado estilo papel técnico'
  }
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'NOT-1',
    title: 'BearTrap SSH retuvo 418 sockets',
    detail: 'Atacante 185.220.101.4 aislado automáticamente en VLAN 250.',
    time: 'Hace 3 min',
    module: 'sentinel',
    unread: true,
    badgeColor: 'text-rose-400 bg-rose-500/15'
  },
  {
    id: 'NOT-2',
    title: 'Clara AI: Parche de Firmware Recomendado',
    detail: 'Core-RT-02 (GlobalTech Corp) tiene actualización pendiente IOS-XE.',
    time: 'Hace 14 min',
    module: 'sentinel',
    unread: true,
    badgeColor: 'text-indigo-400 bg-indigo-500/15'
  },
  {
    id: 'NOT-3',
    title: 'Factura NCF B0100000142 Validada DGII',
    detail: 'Banco BHD León — RD$ 485,000.00 registrados en libro mayor.',
    time: 'Hace 1 hora',
    module: 'portfolio',
    unread: true,
    badgeColor: 'text-emerald-400 bg-emerald-500/15'
  },
  {
    id: 'NOT-4',
    title: 'Snapshot Fortress DB Completado',
    detail: 'Backup cifrado AES-256 de PostgreSQL 16 verificado sin errores.',
    time: 'Hace 2 horas',
    module: 'fortress',
    unread: false,
    badgeColor: 'text-purple-400 bg-purple-500/15'
  }
];

const DEFAULT_PROFILE = {
  name: 'Wellington Núñez',
  initials: 'WN',
  role: 'Director de Arquitectura de Redes, ERP & Ciberseguridad',
  department: 'Dirección Ejecutiva Titanium Core & Sentinel SOC',
  email: 'w.nunez@titaniumcore.do',
  location: 'Santo Domingo, República Dominicana',
  contractType: 'Contrato Ejecutivo Indefinido · Clearance Nivel 4 (Root SOC)',
  contractStart: '15 Ene 2024 · Vigente',
  avatarUrl: '',
  bannerGradient: 'from-sky-600 via-indigo-700 to-emerald-600',
  courses: [
    { title: 'CCNP Enterprise & Advanced Routing (BGP/OSPF/DMVPN)', issuer: 'Cisco Networking Academy', year: '2025' },
    { title: 'FortiGate NSE 7 Enterprise Firewall & ZBPF', issuer: 'Fortinet Training Institute', year: '2025' },
    { title: 'Auditor Líder ISO/IEC 27001 & Ley 53-07 / 172-13 RD', issuer: 'INDOTEL / ISACA', year: '2026' },
    { title: 'Arquitectura de Bases de Datos Cifradas & Alta Disponibilidad', issuer: 'PostgreSQL Global Dev', year: '2026' }
  ]
};

export const TopbarUserAndAlerts = ({ currentTheme, onChangeTheme, onNavigateModule }) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [notifFilter, setNotifFilter] = useState('all');

  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('titanium_user_profile_v1') || 'null');
      return saved ? { ...DEFAULT_PROFILE, ...saved } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('titanium_user_profile_v1', JSON.stringify(profile));
      window.dispatchEvent(new CustomEvent('titanium_profile_updated', { detail: profile }));
    } catch (err) {
      console.warn('No se pudo guardar el perfil en localStorage:', err);
    }
  }, [profile]);

  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseIssuer, setNewCourseIssuer] = useState('');

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleUploadAvatar = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((prev) => ({ ...prev, avatarUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCourse = (e) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) return;
    setProfile((prev) => ({
      ...prev,
      courses: [
        {
          title: newCourseTitle.trim(),
          issuer: newCourseIssuer.trim() || 'Certificación Profesional',
          year: '2026'
        },
        ...prev.courses
      ]
    }));
    setNewCourseTitle('');
    setNewCourseIssuer('');
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const visibleNotifs = notifFilter === 'unread'
    ? notifications.filter((n) => n.unread)
    : notifications;

  return (
    <div className="relative flex items-center gap-2.5">
      {/* BOTÓN DE PALETA DE COLORES (TEMA GENERAL DEL SISTEMA) */}
      <button
        type="button"
        onClick={() => {
          setThemeDrawerOpen(!themeDrawerOpen);
          setNotifOpen(false);
        }}
        title="Paleta de Temas del Sistema"
        className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-sky-400 hover:text-white transition"
      >
        <Palette className="w-4 h-4" />
      </button>

      {/* BOTÓN DE CAMPANA CON NOTIFICACIONES EN VIVO */}
      <button
        type="button"
        onClick={() => {
          setNotifOpen(!notifOpen);
          setThemeDrawerOpen(false);
        }}
        title="Centro de Notificaciones"
        className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white relative transition"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-950 absolute top-1.5 right-1.5" />
        )}
      </button>

      {/* AVATAR DE USUARIO -> ABRE PERFIL */}
      <button
        type="button"
        onClick={() => {
          setProfileOpen(true);
          setNotifOpen(false);
          setThemeDrawerOpen(false);
          setAvatarMenuOpen(false);
        }}
        title="Abrir Perfil y Gestor de Usuario"
        className="w-8 h-8 rounded-full bg-slate-800 hover:ring-2 hover:ring-sky-400 border border-slate-700 flex items-center justify-center text-xs font-bold text-white overflow-hidden transition"
      >
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover no-theme-invert" />
        ) : (
          <span>{profile.initials}</span>
        )}
      </button>

      {/* POPOVER 1: SELECTOR DE TEMAS DEL SISTEMA */}
      {themeDrawerOpen && (
        <div className="absolute right-12 top-12 w-80 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl z-50 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-sky-400" /> Paleta & Temas del Sistema
            </span>
            <button type="button" onClick={() => setThemeDrawerOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {AVAILABLE_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => onChangeTheme(th.id)}
                className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition ${
                  currentTheme === th.id
                    ? 'bg-sky-500/15 border-sky-500/50 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className={`w-5 h-5 rounded-full border-2 shrink-0 no-theme-invert ${th.swatch}`} />
                <div>
                  <strong className="block text-[11px]">{th.name}</strong>
                  <span className="text-[10px] text-slate-400">{th.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* POPOVER 2: CENTRO DE NOTIFICACIONES */}
      {notifOpen && (
        <div className="absolute right-4 top-12 w-96 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl z-50 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <strong className="text-white text-sm block">Notificaciones del Ecosistema</strong>
              <span className="text-[10px] text-slate-400">{unreadCount} alertas sin leer</span>
            </div>
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-[11px] text-sky-400 hover:underline font-semibold flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Marcar leídas
            </button>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setNotifFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                notifFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400'
              }`}
            >
              Todas ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setNotifFilter('unread')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                notifFilter === 'unread' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400'
              }`}
            >
              No leídas ({unreadCount})
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2">
            {visibleNotifs.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item)));
                  setNotifOpen(false);
                  onNavigateModule?.(n.module);
                }}
                className={`p-3 rounded-xl border cursor-pointer transition space-y-1 ${
                  n.unread
                    ? 'bg-slate-950 border-amber-500/30 hover:border-amber-400'
                    : 'bg-slate-950/60 border-slate-800/80 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${n.badgeColor}`}>
                    {n.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">{n.time}</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-snug">{n.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 3: PERFIL DE USUARIO */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-xs my-auto">
            {/* BANNER DEL PERFIL */}
            <div className={`h-32 bg-gradient-to-r ${profile.bannerGradient} relative p-4 flex justify-end items-start no-theme-invert`}>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-xl bg-slate-950/80 text-white hover:bg-slate-950"
                title="Cerrar Perfil"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* CABECERA DE AVATAR + LÁPIZ CON 2 OPCIONES */}
            <div className="px-6 pb-6">
              <div className="relative -mt-12 mb-3 flex flex-wrap items-end justify-between gap-4">
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl bg-slate-800 border-4 border-slate-900 flex items-center justify-center text-2xl font-extrabold text-white overflow-hidden shadow-xl">
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover no-theme-invert" />
                    ) : (
                      <span>{profile.initials}</span>
                    )}
                  </div>

                  {/* BOTÓN LÁPIZ */}
                  <button
                    type="button"
                    onClick={() => setAvatarMenuOpen(!avatarMenuOpen)}
                    title="Editar foto o fondo del perfil"
                    className="absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {avatarMenuOpen && (
                    <div className="absolute left-0 top-26 w-56 bg-slate-900 border border-slate-700 rounded-xl p-2.5 shadow-2xl z-30 space-y-2">
                      <label className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-200 flex items-center gap-2 cursor-pointer transition">
                        <Camera className="w-3.5 h-3.5 text-sky-400" />
                        <span className="font-semibold">Cambiar foto de perfil</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            handleUploadAvatar(e);
                            setAvatarMenuOpen(false);
                          }}
                          className="hidden"
                        />
                      </label>

                      <div className="px-2.5 pt-2 border-t border-slate-800">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1.5 mb-2 font-semibold">
                          <Palette className="w-3 h-3 text-fuchsia-400" /> Fondo del perfil
                        </span>
                        <div className="flex items-center gap-2">
                          {[
                            { grad: 'from-sky-600 via-indigo-700 to-emerald-600', dot: 'bg-sky-500', name: 'Cian & Índigo' },
                            { grad: 'from-slate-800 via-purple-900 to-rose-800', dot: 'bg-purple-600', name: 'Púrpura & Carmesí' },
                            { grad: 'from-emerald-700 via-teal-800 to-cyan-900', dot: 'bg-emerald-500', name: 'Esmeralda & Teal' },
                            { grad: 'from-amber-600 via-orange-700 to-rose-800', dot: 'bg-amber-500', name: 'Ámbar Ejecutivo' }
                          ].map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              title={item.name}
                              onClick={() => {
                                setProfile((prev) => ({ ...prev, bannerGradient: item.grad }));
                                setAvatarMenuOpen(false);
                              }}
                              className={`w-6 h-6 rounded-full ${item.dot} border-2 border-white/50 hover:scale-110 transition no-theme-invert`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Acceso Verificado SOC & ERP
                </span>
              </div>

              <div className="space-y-1 border-b border-slate-800 pb-4">
                <h2 className="text-xl font-extrabold text-white">{profile.name}</h2>
                <p className="text-sm font-semibold text-sky-400">{profile.role}</p>
                <p className="text-slate-400">{profile.department} · {profile.location}</p>
              </div>

              {/* ESPECIFICACIONES DE CONTACTO Y CONTRATO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-4 border-b border-slate-800">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-sky-400" /> Correo Corporativo & Credenciales
                  </span>
                  <strong className="text-white block text-xs">{profile.email}</strong>
                  <span className="text-[11px] text-emerald-400">2FA Hardware Key + Firma Digital DGII Activa</span>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-amber-400" /> Especificaciones de Contrato
                  </span>
                  <strong className="text-white block text-xs">{profile.contractType}</strong>
                  <span className="text-[11px] text-slate-400">Inicio: {profile.contractStart}</span>
                </div>
              </div>

              {/* CURSOS Y CERTIFICACIONES */}
              <div className="pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                    Licencias, Cursos & Certificaciones Técnicas
                  </h3>
                  <Award className="w-4 h-4 text-amber-400" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-40 overflow-y-auto">
                  {profile.courses.map((c, i) => (
                    <div key={i} className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                      <strong className="text-white block">{c.title}</strong>
                      <span className="text-[10px] text-slate-400">{c.issuer} · Expedición {c.year}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddCourse} className="flex flex-wrap gap-2 pt-2">
                  <input
                    type="text"
                    value={newCourseTitle}
                    onChange={(e) => setNewCourseTitle(e.target.value)}
                    placeholder="Agregar nuevo curso o certificación..."
                    className="flex-1 min-w-[200px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white"
                  />
                  <input
                    type="text"
                    value={newCourseIssuer}
                    onChange={(e) => setNewCourseIssuer(e.target.value)}
                    placeholder="Institución (ej. Cisco, AWS)"
                    className="w-44 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-300"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Añadir
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TopbarUserAndAlerts;