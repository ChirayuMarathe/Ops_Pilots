import React from 'react';

export const MetricTile = ({ label, value, hint, icon: Icon, toneClass = 'text-[#8B95A7]', flat = false }) => {
  return (
    <div
      className={
        flat
          ? 'p-4 bg-[#0C0D12] flex flex-col justify-between'
          : 'p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] hover:border-white/[0.18] transition-colors duration-150 flex flex-col justify-between'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7]">
          {label}
        </span>
        {Icon && <Icon className={`w-4 h-4 flex-shrink-0 ${toneClass}`} />}
      </div>
      <div className="mt-3">
        <div className="text-2xl font-display font-bold text-white tabular-nums">{value}</div>
        {hint && <p className="text-xs text-[#8B95A7] mt-1 leading-snug">{hint}</p>}
      </div>
    </div>
  );
};
