import React from 'react';

const STATUS_MAP = {
  healthy: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  online: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  running: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  completed: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  success: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  active: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  connected: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  applied: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  resolved: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
  closed: 'text-[#8B95A7] bg-white/5 border-white/15',

  planned: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/35',
  initialized: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/35',
  in_progress: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/35',
  sandbox_demo: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/35',
  open: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/35',

  degraded: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  warning: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  missing: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  investigating: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  mitigated: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  pending: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  high: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  medium: 'text-amber-300 bg-amber-500/10 border-amber-500/30',

  critical: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  offline: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  failed: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  failure: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  destroyed: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  exited: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  stopped: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
};

export const StatusPill = ({ status, label, className = '' }) => {
  const normalized = String(status || 'unknown').toLowerCase();
  const style = STATUS_MAP[normalized] || 'text-[#B4BDC9] bg-[#14161F] border-white/15';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded font-mono text-[10px] font-medium uppercase tracking-wider border tabular-nums ${style} ${className}`}
    >
      {label || status || 'unknown'}
    </span>
  );
};
