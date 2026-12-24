import React from 'react';
import type { IVLabsCuePoint, IVLabsSegment } from '../../schema/ivlabsSchema';

interface SegmentCueBarProps {
  segment: IVLabsSegment;
  cues: IVLabsCuePoint[];
  onTestCue: (cue: IVLabsCuePoint) => void;
  onTransitionNext: (targetSegmentId: string) => void;
}

export const SegmentCueBar: React.FC<SegmentCueBarProps> = ({
  segment,
  cues,
  onTestCue,
  onTransitionNext,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-slate-400">Segment cues:</span>
      {cues.length === 0 ? (
        <span className="text-slate-500">None</span>
      ) : (
        cues.map((cue) => (
          <button
            key={cue.id}
            type="button"
            onClick={() => onTestCue(cue)}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono text-[11px]"
          >
            Test @{cue.time}s ({cue.interactionType})
          </button>
        ))
      )}
    </div>

    {segment.nextSegmentId && (
      <button
        type="button"
        onClick={() => onTransitionNext(segment.nextSegmentId!)}
        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
      >
        Next → {segment.nextSegmentId}
      </button>
    )}
  </div>
);