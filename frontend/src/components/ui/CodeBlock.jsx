import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export const CodeBlock = ({ code = '', language = 'text', maxHeightClass = 'max-h-72', copyable = true }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <div className="rounded-lg bg-[#050507] border border-white/10 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0C0D12] border-b border-white/10">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B95A7]">
          {language}
        </span>
        {copyable && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#8B95A7] hover:text-white transition-colors duration-150"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        )}
      </div>
      <pre
        className={`p-3.5 text-xs font-mono text-[#E2E8F0] overflow-auto overscroll-contain whitespace-pre-wrap break-words leading-relaxed tabular-nums ${maxHeightClass}`}
      >
        {code}
      </pre>
    </div>
  );
};
