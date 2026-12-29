import React, { useState, useEffect } from 'react';
import { Menu, X, User, ArrowUpRight, MessageCircle, Rocket, ClipboardList, Cookie } from 'lucide-react';
import { EwbLogo } from './EwbBrandKit.jsx';
import { getWhatsAppHref, isCampaignActive } from './state.js';
import '../../themes/ewb/theme.css';

export function navigateEwb(to) {
  const [path, hash] = to.split('#');
  const targetPath = path || '/';
  if (window.location.pathname !== targetPath) {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  if (hash) {
    setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function EwbLink({ to, children, className = '', onClick }) {
  const handleClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (onClick) onClick(e);
    navigateEwb(to);
  };
  return (
    <a href={to} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}

const NAV_ITEMS = [
  { label: 'Inicio', to: '/' },
  { label: 'Servicios', to: '/servicios' },
  { label: 'Planes', to: '/planes' },
  { label: 'Campaña Fundadores', to: '/campana', highlight: true },
  { label: 'Auditoría', to: '/nosotros' },
];

export function EwbLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const [portalUser, setPortalUser] = useState(null);
  const [cookieChoice, setCookieChoice] = useState(() => {
    try { return localStorage.getItem('ewb_cookie_consent_v1') || ''; } catch { return ''; }
  });

  useEffect(() => {
    const syncPath = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    try {
      const saved = localStorage.getItem('ewb_portal_user');
      if (saved) setPortalUser(JSON.parse(saved));
    } catch {
      // ignore
    }
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  // Cambios del número/ajustes desde Titanium: remonta el contenido para que los botones usen el valor nuevo.
  const [settingsVersion, setSettingsVersion] = useState(0);
  useEffect(() => {
    const bump = () => setSettingsVersion((v) => v + 1);
    window.addEventListener('ewb:settings', bump);
    return () => window.removeEventListener('ewb:settings', bump);
  }, []);

  const saveCookieChoice = (val) => {
    try { localStorage.setItem('ewb_cookie_consent_v1', val); } catch { /* ignore */ }
    setCookieChoice(val);
  };

  const whatsappHref = getWhatsAppHref();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B132B] font-sans selection:bg-[#1D4ED8] selection:text-white">
      {isCampaignActive() && (
        <div className="bg-[#0B132B] text-white text-xs py-2 px-4 border-b border-slate-800">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] font-semibold">
                <Rocket className="w-3.5 h-3.5" /> Cupos Abiertos 2026
              </span>
              <span className="text-slate-200">
                Desarrollo Base <strong>$0</strong> para empresas fundadoras + opción de código fuente al cumplir plazo.
              </span>
            </div>
            <EwbLink
              to="/campana"
              className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#10B981] transition-colors"
            >
              Ver condiciones <ArrowUpRight className="w-3.5 h-3.5" />
            </EwbLink>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
          <EwbLink to="/" className="shrink-0 focus:outline-none">
            <EwbLogo size="sm" showSubtitle={true} />
          </EwbLink>

          <nav className="hidden lg:flex items-center gap-1.5 min-w-0">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.to;
              return (
                <EwbLink
                  key={item.to}
                  to={item.to}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0B132B] text-white shadow-sm'
                      : item.highlight
                      ? 'text-[#1D4ED8] bg-[#1D4ED8]/8 hover:bg-[#1D4ED8]/15'
                      : 'text-slate-600 hover:text-[#0B132B] hover:bg-slate-100'
                  }`}
                >
                  {item.highlight && <Rocket className="w-3.5 h-3.5" />}
                  {item.label}
                </EwbLink>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center gap-3 shrink-0 lg:pl-4 lg:border-l lg:border-slate-200">
            <EwbLink
              to="/cotizar"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold whitespace-nowrap bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] shadow-sm transition-all"
            >
              <ClipboardList className="w-4 h-4" /> Cotizar
            </EwbLink>
            <EwbLink
              to="/portal"
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap border transition-all ${
                currentPath === '/portal'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-md shadow-[#1D4ED8]/20'
                  : 'bg-white text-[#0B132B] border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <User className="w-4 h-4" />
              <span>{portalUser ? portalUser.name?.split(' ')[0] || 'Mi Consola' : 'Mi Cuenta'}</span>
            </EwbLink>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2.5 rounded-xl border border-slate-200 text-[#0B132B] hover:bg-slate-50"
            aria-label="Abrir menú"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-xl">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.to;
              return (
                <EwbLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                    active ? 'bg-[#0B132B] text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </EwbLink>
              );
            })}
            <EwbLink
              to="/cotizar"
              onClick={() => setMobileOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#10B981] text-[#0B132B] font-extrabold text-sm"
            >
              <ClipboardList className="w-4 h-4" /> Cotizar mi proyecto
            </EwbLink>
            <div className="pt-2 border-t border-slate-100">
              <EwbLink
                to="/portal"
                onClick={() => setMobileOpen(false)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm"
              >
                <User className="w-4 h-4" />
                {portalUser ? 'Entrar a Mi Consola Cloud' : 'Iniciar Sesión / Crear Cuenta'}
              </EwbLink>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1"><React.Fragment key={settingsVersion}>{children}</React.Fragment></main>

      <footer className="bg-[#0B132B] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="inline-block bg-white px-3.5 py-2.5 rounded-xl">
              <EwbLogo size="sm" showSubtitle={true} />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Ingeniería de software empresarial, sistemas a medida e infraestructura cloud gestionada en piloto automático.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              Todos los motores operativos · SLA 99.9%
            </div>
          </div>

          <div>
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Plataforma</h3>
            <ul className="space-y-2.5 text-sm">
              <li><EwbLink to="/servicios" className="hover:text-white transition-colors">Servicios</EwbLink></li>
              <li><EwbLink to="/planes" className="hover:text-white transition-colors">Planes y Puntos</EwbLink></li>
              <li><EwbLink to="/campana" className="hover:text-white transition-colors">Campaña Fundadores</EwbLink></li>
              <li><EwbLink to="/nosotros" className="hover:text-white transition-colors">Auditoría Técnica</EwbLink></li>
              <li><EwbLink to="/portal" className="hover:text-white transition-colors">Portal y Consola del Cliente</EwbLink></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Ecosistema Core</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>Titanium Core ERP — Operaciones</li>
              <li>Motor Teseo — Facturación y Cuotas</li>
              <li>Motor Sentinel — Vigilancia 24/7</li>
              <li>Motor Fortress — Backups AES-256</li>
              <li>Masa Madre — Sincronización Cloud</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-white font-bold text-sm uppercase tracking-wider">Contacto Directo</h3>
            <p className="text-sm text-slate-400">
              ¿Listo para escalar tu empresa con arquitectura propia? Agenda tu auditoría técnica.
            </p>
            <div className="flex flex-col gap-2.5">
              <EwbLink
                to="/nosotros"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white text-sm font-bold transition-colors"
              >
                Solicitar Auditoría <ArrowUpRight className="w-4 h-4" />
              </EwbLink>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 hover:border-[#10B981] text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#10B981]" /> Hablar por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} EWB SYSTEMS — Efficient Workflow Builder. Todos los derechos reservados.</span>
            <div className="flex flex-wrap items-center gap-5">
              <EwbLink to="/legal#privacidad" className="hover:text-white font-semibold text-slate-200">Política de Privacidad</EwbLink>
              <EwbLink to="/legal#cookies" className="hover:text-white">Cookies</EwbLink>
              <EwbLink to="/legal#pagos" className="hover:text-white">Seguridad de Pagos</EwbLink>
            </div>
          </div>
        </div>
      </footer>

      {!cookieChoice && (
        <div role="region" aria-label="Aviso de cookies" className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-[#0B132B] text-white border border-slate-700 rounded-2xl p-4 shadow-2xl space-y-3">
          <div className="flex items-start gap-2.5">
            <Cookie className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
            <p className="text-xs text-slate-200 leading-relaxed">
              Usamos almacenamiento esencial (cookies/localStorage) para tu sesión del portal, borrador de cotización y preferencias. No vendemos datos ni usamos rastreadores publicitarios.{' '}
              <EwbLink to="/legal#cookies" className="text-[#10B981] font-bold underline">Ver Política de Privacidad y Cookies</EwbLink>.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => saveCookieChoice('essential')} className="px-3 py-1.5 rounded-lg border border-slate-600 text-xs font-semibold text-slate-200 hover:bg-slate-800">
              Solo esenciales
            </button>
            <button type="button" onClick={() => saveCookieChoice('accepted')} className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-500 text-[#0B132B] text-xs font-extrabold">
              Aceptar
            </button>
          </div>
        </div>
      )}

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Contactar por WhatsApp"
          className="fixed bottom-5 right-5 z-40 w-13 h-13 rounded-full bg-[#0B132B] hover:bg-[#1D4ED8] text-white shadow-xl border border-slate-700 flex items-center justify-center transition-all hover:scale-105"
        >
          <MessageCircle className="w-6 h-6 text-[#10B981]" />
        </a>
      )}
    </div>
  );
}