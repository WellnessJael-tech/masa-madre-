import React, { useState } from 'react';

export function EwbLogo({ size = 'md', showSubtitle = true, className = '' }) {
  const dimensions = {
    sm: { width: 138, height: showSubtitle ? 44 : 34 },
    md: { width: 176, height: showSubtitle ? 56 : 42 },
    lg: { width: 250, height: showSubtitle ? 80 : 60 },
  }[size] || { width: 176, height: 56 };

  return (
    <div className={`inline-flex items-center select-none ${className}`} aria-label="EWB Systems — Efficient Workflow Builder">
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox={showSubtitle ? '0 0 320 98' : '0 0 320 74'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M14 14H62V25H27V37H57V48H27V60H63V71H14V14Z" fill="#0B132B" />
        <defs>
          <clipPath id="ewb-official-w-clip">
            <path d="M72 14H86L97 53L108 18H118L129 53L140 14H154L136 71H123L113 38L103 71H90L72 14Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#ewb-official-w-clip)">
          <rect x="70" y="12" width="86" height="62" fill="#0B132B" />
          <polygon points="84,72 136,24 156,24 156,72" fill="#1D4ED8" />
        </g>
        <path
          d="M164 14H194C206 14 213 20 213 29C213 35.5 209 40 203 41.8C210.5 43.5 215 48.5 215 56C215 65.5 207.5 71 194.5 71H164V14ZM177 37.5H192C197.5 37.5 200.5 35 200.5 30.8C200.5 26.5 197.5 24.2 192 24.2H177V37.5ZM177 60.8H193.5C199.2 60.8 202.2 58.2 202.2 53.8C202.2 49.2 199 46.8 193.2 46.8H177V60.8Z"
          fill="#0B132B"
        />
        <rect x="224" y="14" width="82" height="22" rx="5" fill="#1D4ED8" />
        <text
          x="265"
          y="28.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Inter, system-ui, -apple-system, sans-serif"
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="1.2"
        >
          SYSTEMS
        </text>
        {showSubtitle && (
          <text
            x="14"
            y="91"
            fill="#0B132B"
            fontFamily="Inter, system-ui, -apple-system, sans-serif"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="1.4"
          >
            EFFICIENT WORKFLOW BUILDER
          </text>
        )}
      </svg>
    </div>
  );
}

export function EwbCircularSeal({ className = 'w-44 h-44' }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src="/badge-ewb.jpeg"
        alt="EWB Systems Sello Oficial"
        onError={() => setImgFailed(true)}
        className={`rounded-full object-cover border border-slate-200 shadow-lg bg-white ${className}`}
      />
    );
  }

  return (
    <div className={`rounded-full border border-slate-200 bg-white shadow-lg flex items-center justify-center p-4 ${className}`}>
      <EwbLogo size="sm" />
    </div>
  );
}

export function ArchitecturalCrosshairs() {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none select-none absolute top-3 left-3 text-slate-300 font-mono text-xs">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute top-3 right-3 text-slate-300 font-mono text-xs">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute bottom-3 left-3 text-slate-300 font-mono text-xs">+</span>
      <span aria-hidden="true" className="pointer-events-none select-none absolute bottom-3 right-3 text-slate-300 font-mono text-xs">+</span>
    </>
  );
}
