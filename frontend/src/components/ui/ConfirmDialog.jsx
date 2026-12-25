import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

export const ConfirmDialog = ({
  open,
  onCancel,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'destructive', // destructive | warning | primary
  busy = false,
}) => {
  const toneClasses = {
    destructive: 'bg-rose-500 hover:bg-rose-400 text-white',
    warning: 'bg-amber-400 hover:bg-amber-300 text-[#050507]',
    primary: 'bg-white hover:bg-[#B4BDC9] text-[#050507]',
  };

  return (
    <ModalDialog open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-amber-400 flex-shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-sm text-[#B4BDC9] leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#14161F] text-[#B4BDC9] hover:text-white border border-white/10 transition-colors duration-150 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 ${
              toneClasses[tone] || toneClasses.destructive
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
