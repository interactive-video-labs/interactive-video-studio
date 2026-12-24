import React from 'react';

interface BackendSyncModalProps {
  open: boolean;
  baseUrl: string;
  projectId: string;
  sessionId: string;
  authToken: string;
  isBusy: boolean;
  onBaseUrlChange: (value: string) => void;
  onProjectIdChange: (value: string) => void;
  onSessionIdChange: (value: string) => void;
  onAuthTokenChange: (value: string) => void;
  onLoadProject: () => void;
  onSaveProject: () => void;
  onClose: () => void;
}

export const BackendSyncModal: React.FC<BackendSyncModalProps> = ({
  open,
  baseUrl,
  projectId,
  sessionId,
  authToken,
  isBusy,
  onBaseUrlChange,
  onProjectIdChange,
  onSessionIdChange,
  onAuthTokenChange,
  onLoadProject,
  onSaveProject,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-md p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Backend Sync (FastAPI / Flask)</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-slate-400">Base URL</span>
          <input
            type="url"
            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5"
            value={baseUrl}
            onChange={(e) => onBaseUrlChange(e.target.value)}
            placeholder="Leave blank to use the local Vite proxy"
          />
          <span className="text-slate-500">
            Blank uses the development proxy to http://localhost:8000.
          </span>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-slate-400">Project ID</span>
            <input
              type="text"
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 font-mono"
              value={projectId}
              onChange={(e) => onProjectIdChange(e.target.value)}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-400">Preview Session ID</span>
            <input
              type="text"
              className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 font-mono"
              value={sessionId}
              onChange={(e) => onSessionIdChange(e.target.value)}
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-slate-400">Bearer Token (optional)</span>
          <input
            type="password"
            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5"
            value={authToken}
            onChange={(e) => onAuthTokenChange(e.target.value)}
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={onLoadProject}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
          >
            Load Project
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onSaveProject}
            className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
          >
            Save Project
          </button>
        </div>
      </div>
    </div>
  );
};