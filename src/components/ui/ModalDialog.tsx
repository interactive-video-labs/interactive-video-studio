import React, { useEffect } from 'react';

export interface ModalDialogProps {
  open: boolean;
  title: React.ReactNode;
  maxWidthClassName?: string;
  headerMeta?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel?: string;
  className?: string;
  bodyClassName?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ModalDialog: React.FC<ModalDialogProps> = ({
  open,
  title,
  maxWidthClassName = 'max-w-2xl',
  headerMeta,
  headerActions,
  footer,
  closeLabel = 'Close dialog',
  className = '',
  bodyClassName = 'p-4 space-y-3 overflow-y-auto text-xs',
  onClose,
  children,
}) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`bg-slate-900 border border-slate-700 rounded-lg w-full ${maxWidthClassName} max-h-[90vh] flex flex-col overflow-hidden ${className}`}
      >
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {typeof title === 'string' ? (
              <h2 className="text-sm font-semibold text-slate-100 truncate">
                {title}
              </h2>
            ) : (
              title
            )}
            {headerMeta}
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-slate-400 hover:text-white"
              aria-label={closeLabel}
            >
              ✕
            </button>
          </div>
        </div>

        <div className={bodyClassName}>{children}</div>

        {footer && (
          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2 text-xs">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};