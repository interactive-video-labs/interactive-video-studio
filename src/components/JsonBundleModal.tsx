import React from 'react';

interface JsonBundleModalProps {
  open: boolean;
  draft: string;
  error: string | null;
  isBusy: boolean;
  onDraftChange: (value: string) => void;
  onLoadRemoteConfig: () => void;
  onApply: () => void;
  onClose: () => void;
}

export const JsonBundleModal: React.FC<JsonBundleModalProps> = ({
  open,
  draft,
  error,
  isBusy,
  onDraftChange,
  onLoadRemoteConfig,
  onApply,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Project JSON Bundle</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={onLoadRemoteConfig}
              className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
            >
              Load Remote Config
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>
        <textarea
          rows={18}
          className="w-full font-mono text-xs bg-slate-950 border border-slate-800 rounded p-3 text-slate-100"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
        />
        {error && <div className="text-xs text-red-400">{error}</div>}
        <div className="flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onApply}
            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
          >
            Apply Bundle
          </button>
        </div>
      </div>
    </div>
  );
};