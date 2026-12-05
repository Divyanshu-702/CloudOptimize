import React from 'react';

export const AuthVisualPanel: React.FC = () => {
  return (
    <section
      aria-label="OptiSched-X workspace overview"
      className="auth-dark-panel relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#080a0f] border-r border-slate-800/80 p-10 xl:p-14 text-slate-100 select-none"
    >
      {/* Subtle Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(circle at 42% 45%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(circle at 42% 45%, black 20%, transparent 78%)',
        }}
      />

      {/* Restrained Animated Ambient Light Fields */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-blue-600/15 blur-[120px] animate-auth-float-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -right-24 w-[420px] h-[420px] rounded-full bg-indigo-500/12 blur-[120px] animate-auth-float-reverse"
      />

      {/* Top Brand Lockup */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 backdrop-blur-md flex items-center justify-center">
          <svg
            viewBox="0 0 20 20"
            className="w-5 h-5 text-slate-100"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="6" height="6" />
            <rect x="11" y="3" width="6" height="4" />
            <rect x="3" y="11" width="4" height="6" />
            <rect x="9" y="9" width="8" height="8" stroke="#60a5fa" />
          </svg>
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight text-white">OptiSched-X</div>
          <div className="text-[11px] text-slate-400">
            Intelligent Hybrid Cloud Scheduler
          </div>
        </div>
      </div>

      {/* Center Welcome Typography & Abstract 3D Glass Illustration */}
      <div className="relative z-10 my-auto py-8 space-y-8 max-w-lg">
        <div className="space-y-3">
          <h1 className="text-4xl xl:text-[44px] font-semibold tracking-tight text-white leading-[1.12]">
            Welcome Back
          </h1>
          <p className="text-base text-slate-400 leading-relaxed">
            Sign in to continue your journey.
          </p>
        </div>

        {/* Bespoke Abstract 3D Isometric Glass Architecture Artwork */}
        <div className="relative py-2">
          <svg
            viewBox="0 0 440 240"
            className="w-full max-w-[430px] h-auto overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="glassPlaneTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#1e293b" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id="glassPlaneMid" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0.06" />
              </linearGradient>
              <linearGradient id="glassEdge" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.55" />
                <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="prismSide" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.04" />
              </linearGradient>
            </defs>

            {/* Base Isometric Glass Platform */}
            <g className="animate-auth-float-slow">
              <polygon
                points="210,140 365,185 210,230 55,185"
                fill="url(#glassPlaneMid)"
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="1"
              />
              {/* Subtle Scheduling Track Lines on Base Plane */}
              <line x1="120" y1="172" x2="275" y2="211" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              <line x1="155" y1="158" x2="310" y2="197" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
            </g>

            {/* Middle Suspended Glass Layer */}
            <g className="animate-auth-float-reverse">
              <polygon
                points="210,82 350,124 210,166 70,124"
                fill="url(#glassPlaneTop)"
                stroke="url(#glassEdge)"
                strokeWidth="1.2"
              />
              {/* Execution Slice Blocks */}
              <polygon
                points="156,118 206,104 228,111 178,125"
                fill="rgba(59,130,246,0.45)"
                stroke="rgba(147,197,253,0.65)"
                strokeWidth="1"
              />
              <polygon
                points="222,126 262,114 282,120 242,132"
                fill="rgba(99,102,241,0.35)"
                stroke="rgba(165,180,252,0.55)"
                strokeWidth="1"
              />
              <polygon
                points="182,138 214,129 232,134 200,143"
                fill="rgba(16,185,129,0.35)"
                stroke="rgba(110,231,183,0.5)"
                strokeWidth="1"
              />
            </g>

            {/* Top Floating Architectural 3D Prism */}
            <g className="animate-auth-float-slow">
              <polygon
                points="210,20 278,52 210,84 142,52"
                fill="rgba(255,255,255,0.06)"
                stroke="rgba(147,197,253,0.6)"
                strokeWidth="1.25"
              />
              <polygon
                points="142,52 210,84 210,112 142,80"
                fill="url(#prismSide)"
                stroke="rgba(96,165,250,0.3)"
                strokeWidth="1"
              />
              <polygon
                points="278,52 210,84 210,112 278,80"
                fill="rgba(30,41,59,0.45)"
                stroke="rgba(148,163,184,0.28)"
                strokeWidth="1"
              />
              {/* Vertical Connector Beams */}
              <line
                x1="210"
                y1="112"
                x2="210"
                y2="166"
                stroke="rgba(96,165,250,0.35)"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            </g>

            {/* Crisp Orbital Nodes */}
            <circle cx="96" cy="82" r="3" fill="#60a5fa" fillOpacity="0.8" />
            <circle cx="332" cy="74" r="2.5" fill="#a5b4fc" fillOpacity="0.7" />
            <circle cx="352" cy="160" r="2.5" fill="#34d399" fillOpacity="0.65" />
          </svg>
        </div>
      </div>

      {/* Bottom Motivational Tagline */}
      <div className="relative z-10 space-y-2.5 max-w-md">
        <p className="text-sm text-slate-300 leading-relaxed">
          Precision hybrid workload orchestration built for cloud teams that value speed, cost clarity, and reliability.
        </p>
        <p className="text-xs font-mono text-slate-500">
          HCF Tiering &middot; SJF Ordering &middot; Cost-Aware Round Robin
        </p>
      </div>
    </section>
  );
};
