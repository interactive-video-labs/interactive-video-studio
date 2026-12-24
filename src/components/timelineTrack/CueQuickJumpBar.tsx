import React from 'react';
import type { IVLabsCuePoint } from '../../schema/ivlabsSchema';
import { formatSec } from './timelineFormat';

interface CueQuickJumpBarProps {
  cues: IVLabsCuePoint[];
  selectedCueId: string | null;
  onSeek: (seconds: number) => void;
  onSelectCue: (cueId: string) => void;
  onDeleteCue?: (cueId: string) => void;
}

export const CueQuickJumpBar: React.FC<CueQuickJumpBarProps> = ({
  cues,
  selectedCueId,
  onSeek,
  onSelectCue,
  onDeleteCue,
}) => {
  if (cues.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 text-[11px]">
      {cues.map((cue) => {
        const isSelected = cue.id === selectedCueId;
        return (
          <div
            key={cue.id}
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
              isSelected
                ? 'bg-indigo-950/90 border-indigo-400 text-indigo-100'
                : 'bg-slate-950 border-slate-800 text-slate-300'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                onSeek(cue.time);
                onSelectCue(cue.id);
              }}
              className="font-mono hover:underline"
            >
              {formatSec(cue.time)}
            </button>
            <span className="text-slate-500">·</span>
            <button
              type="button"
              onClick={() => onSelectCue(cue.id)}
              className="truncate max-w-[160px]"
            >
              {cue.subtitleMatch ? `CC: "${cue.subtitleMatch}"` : cue.prompt}
            </button>
            {onDeleteCue && (
              <button
                type="button"
                onClick={() => onDeleteCue(cue.id)}
                className="ml-0.5 text-slate-500 hover:text-rose-400"
                title="Delete cue"
              >
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};