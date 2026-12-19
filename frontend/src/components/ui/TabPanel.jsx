import React from 'react';

export const TabPanel = ({ tabs = [], activeTab, onChange, children }) => {
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0C0D12] border border-white/[0.09] w-fit max-w-full overflow-x-auto"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
                active
                  ? 'bg-[#14161F] text-white border border-white/[0.14]'
                  : 'text-[#8B95A7] hover:text-white border border-transparent'
              }`}
            >
              {Icon && (
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#00F0FF]' : 'text-[#8B95A7]'}`} />
              )}
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge !== null && (
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-white/5 text-[#B4BDC9] tabular-nums">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{children}</div>
    </div>
  );
};
