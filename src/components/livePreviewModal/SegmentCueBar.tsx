import React from 'react';
import type { IVLabsCuePoint, IVLabsSegment } from '../../schema/ivlabsSchema';
import { Button } from '../ui';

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
          <Button
            key={cue.id}
            size="xs"
            onClick={() => onTestCue(cue)}
            className="font-mono text-[11px]"
          >
            Test @{cue.time}s ({cue.interactionType})
          </Button>
        ))
      )}
    </div>

    {segment.nextSegmentId && (
      <Button
        variant="success"
        size="md"
        onClick={() => onTransitionNext(segment.nextSegmentId!)}
      >
        Next → {segment.nextSegmentId}
      </Button>
    )}
  </div>
);