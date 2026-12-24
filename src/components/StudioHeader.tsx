import React, { useRef } from 'react';
import type { IVLabsSegment } from '../schema/ivlabsSchema';

interface StudioHeaderProps {
  version: string;
  entrySegmentId: string;
  segments: IVLabsSegment[];
  errorCount: number;
  warningCount: number;
  copied: boolean;
  onEntrySegmentChange: (segmentId: string) => void;
  onOpenPreview: () => void;
  onOpenBackendModal: () => void;
  onImportFile: (file: File) => Promise<void>;
  onOpenJsonEditor: () => void;
  onCopyJson: () => void;
  onExportJson: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  version,
  entrySegmentId,
  segments,
  errorCount,
  warningCount,
  copied,
  onEntrySegmentChange,
  onOpenPreview,
  onOpenBackendModal,
  onImportFile,
  onOpenJsonEditor,
  onCopyJson,
  onExportJson,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportFile(file);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <img
          src="/logo.svg"
          alt=""
          aria-hidden="true"
          className="h-9 w-auto"
        />
        <span className="font-semibold tracking-tight text-sm sm:text-base">
          Interactive Video Studio
        </span>
        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
          v{version}
        </span>

        <label className="text-xs text-slate-400 flex items-center gap-1.5">
          Entry:
          <select
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs"
            value={entrySegmentId}
            onChange={(e) => onEntrySegmentChange(e.target.value)}
          >
            {segments.map((seg) => (
              <option key={seg.id} value={seg.id}>
                {seg.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`px-2 py-1 rounded border font-mono ${
            errorCount > 0
              ? 'bg-red-950/60 border-red-700 text-red-200'
              : warningCount > 0
                ? 'bg-amber-950/60 border-amber-700 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
          }`}
        >
          {errorCount} err · {warningCount} warn
        </span>

        <button
          type="button"
          onClick={onOpenPreview}
          className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
        >
          Live Preview
        </button>

        <button
          type="button"
          onClick={onOpenBackendModal}
          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
        >
          Backend Sync
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
        >
          Import
        </button>
        <button
          type="button"
          onClick={onOpenJsonEditor}
          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
        >
          JSON
        </button>
        <button
          type="button"
          onClick={onCopyJson}
          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={onExportJson}
          className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
        >
          Export
        </button>
      </div>
    </header>
  );
};