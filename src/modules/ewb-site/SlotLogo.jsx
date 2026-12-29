import React, { useState } from 'react';
import { Crown, Sparkles, Award } from 'lucide-react';

const FRAMES = {
  prismatic: { ring: 'from-cyan-300 via-[#1D4ED8] to-[#10B981]', label: 'Cupo Fundador', Icon: Sparkles, tone: 'bg-cyan-400 text-[#0B132B]' },
  gold: { ring: 'from-amber-200 via-amber-500 to-amber-300', label: 'Mención Honorífica', Icon: Award, tone: 'bg-amber-400 text-[#0B132B]' },
  founder: { ring: 'from-slate-200 via-slate-400 to-slate-100', label: 'Cupo Fundador', Icon: Crown, tone: 'bg-slate-200 text-[#0B132B]' },
  none: { ring: 'from-slate-300 via-slate-500 to-slate-300', label: 'Ganador', Icon: Crown, tone: 'bg-slate-200 text-[#0B132B]' },
};

export function isSafeImgSrc(url) {
  const s = String(url || '').trim();
  return /^https?:\/\/\S+$/i.test(s) || /^\/[^\s]*$/.test(s) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s);
}

/** Marco metálico "Cupo Fundador / Ganador" para el logo de una empresa. Fondo neutro para logos blancos/transparentes. */
export function SlotLogo({ src, name, slotLabel, variant = 'none' }) {
  const [failed, setFailed] = useState(false);
  const f = FRAMES[variant] || FRAMES.none;
  const showImg = isSafeImgSrc(src) && !failed;
  const initials = String(name || slotLabel || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="relative w-full max-w-[200px]">
      <div className={`rounded-2xl p-[3px] bg-gradient-to-br ${f.ring} shadow-lg shadow-black/30`}>
        <div className="rounded-[14px] h-20 flex items-center justify-center p-3 bg-gradient-to-br from-slate-100 via-white to-slate-200">
          {showImg ? (
            <img src={src} alt={name || slotLabel || 'Logo'} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="max-h-full max-w-full object-contain drop-shadow-sm" />
          ) : (
            <span className="text-2xl font-black tracking-wider text-[#0B132B]/70" aria-hidden="true">{initials}</span>
          )}
        </div>
      </div>
      <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow ${f.tone}`}>
        <f.Icon className="w-3 h-3" /> {f.label}
      </span>
    </div>
  );
}
