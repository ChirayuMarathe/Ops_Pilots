import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, ArrowRight } from 'lucide-react';

export const WorkflowExplainer = ({
  title,
  summary,
  steps = [],
  tryItHint,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl bg-[#0C0D12] border border-white/[0.09]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#14161F]/60 rounded-xl transition-colors duration-150"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpen className="w-4 h-4 text-[#00F0FF] flex-shrink-0" />
          <span className="text-xs font-medium text-white truncate">{title}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#8B95A7] flex-shrink-0">
          <span>{open ? 'Hide guide' : 'How it works'}</span>
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-white/[0.08] space-y-3 text-xs">
          <p className="text-[#B4BDC9] leading-relaxed max-w-3xl">{summary}</p>
          {steps.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {steps.map((step, index) => (
                <React.Fragment key={step}>
                  <span className="px-2.5 py-1 rounded-md bg-[#14161F] border border-white/10 font-mono text-[11px] text-white">
                    {step}
                  </span>
                  {index < steps.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-[#8B95A7]" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          {tryItHint && (
            <p className="font-mono text-[11px] text-[#00F0FF]/90 pt-1">{tryItHint}</p>
          )}
        </div>
      )}
    </div>
  );
};
