import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export const ModalDialog = ({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-lg',
  children,
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onClose?.()}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={handleBackdropClick}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      className={`opspilot-dialog ${maxWidthClass}`}
    >
      <div className="w-full rounded-xl bg-[#0C0D12] border border-white/15 shadow-elevation overflow-hidden text-left">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#14161F]/70">
          <div className="space-y-1">
            {title && (
              <h2 id={titleId} className="text-base font-display font-semibold text-white">
                {title}
              </h2>
            )}
            {description && (
              <p id={descId} className="text-xs text-[#8B95A7] leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#8B95A7] hover:text-white hover:bg-white/5 transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
};
