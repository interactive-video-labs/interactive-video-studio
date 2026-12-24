import React from 'react';
import type { IVLabsCuePoint } from '../../schema/ivlabsSchema';
import { Button, InsetCard } from '../ui';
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
          <InsetCard
            key={cue.id}
            className={`inline-flex items-center gap-1 px-2 py-0.5 ${
              isSelected
                ? 'bg-indigo-950/90 border-indigo-400 text-indigo-100'
                : 'text-slate-300'
            }`}
          >
            <Button
              variant="ghost"
              onClick={() => {
                onSeek(cue.time);
                onSelectCue(cue.id);
              }}
              className="font-mono hover:underline text-inherit hover:text-inherit"
            >
              {formatSec(cue.time)}
            </Button>
            <span className="text-slate-500">·</span>
            <Button
              variant="ghost"
              onClick={() => onSelectCue(cue.id)}
              className="truncate max-w-[160px] text-inherit hover:text-inherit"
            >
              {cue.subtitleMatch ? `CC: "${cue.subtitleMatch}"` : cue.prompt}
            </Button>
            {onDeleteCue && (
              <Button
                variant="dangerGhost"
                onClick={() => onDeleteCue(cue.id)}
                className="ml-0.5 text-slate-500 hover:text-rose-400"
                title="Delete cue"
              >
                ×
              </Button>
            )}
          </InsetCard>
        );
      })}
    </div>
  );
};