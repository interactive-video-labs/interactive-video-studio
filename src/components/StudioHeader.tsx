import React, { useRef } from 'react';
import type { IVLabsSegment } from '../schema/ivlabsSchema';
import { Button, SegmentSelect, StatusBadge } from './ui';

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

  const validationTone =
    errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'success';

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
        <StatusBadge tone="neutral" className="text-xs px-2">
          v{version}
        </StatusBadge>

        <label className="text-xs text-slate-400 flex items-center gap-1.5">
          Entry:
          <SegmentSelect
            segments={segments}
            includeEmptyOption={false}
            className="w-auto bg-slate-800 px-2 py-1 text-xs"
            value={entrySegmentId}
            onChange={(e) => onEntrySegmentChange(e.target.value)}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <StatusBadge tone={validationTone} className="px-2 py-1">
          {errorCount} err · {warningCount} warn
        </StatusBadge>

        <Button variant="primary" size="md" onClick={onOpenPreview}>
          Live Preview
        </Button>

        <Button size="md" onClick={onOpenBackendModal}>
          Backend Sync
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button size="md" onClick={() => fileInputRef.current?.click()}>
          Import
        </Button>
        <Button size="md" onClick={onOpenJsonEditor}>
          JSON
        </Button>
        <Button size="md" onClick={onCopyJson}>
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="success" size="md" onClick={onExportJson}>
          Export
        </Button>
      </div>
    </header>
  );
};