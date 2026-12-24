import React from 'react';
import type { IVLabsSegment } from '../../schema/ivlabsSchema';
import { Button } from '../ui';
import { formatSec } from './timelineFormat';

interface TimelineHeaderProps {
  segment: IVLabsSegment;
  duration: number;
  playheadTime: number;
  zoom: number;
  onAddCueAtTime: (time: number) => void;
  onZoomChange: (nextZoom: number) => void;
}

export const TimelineHeader: React.FC<TimelineHeaderProps> = ({
  segment,
  duration,
  playheadTime,
  zoom,
  onAddCueAtTime,
  onZoomChange,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
    <div className="flex items-center gap-2 min-w-0">
      <h3 className="font-semibold text-slate-100 shrink-0">Timeline Track</h3>
      <span className="text-slate-400 font-mono truncate">
        {segment.title} ({formatSec(duration)})
      </span>
    </div>

    <div className="flex items-center gap-1.5">
      <Button
        size="sm"
        onClick={() => onAddCueAtTime(Number(playheadTime.toFixed(1)))}
      >
        + Cue @ {formatSec(playheadTime)}
      </Button>
      <Button
        size="sm"
        onClick={() =>
          onZoomChange(Math.max(1, Number((zoom - 0.5).toFixed(1))))
        }
        disabled={zoom <= 1}
        title="Zoom out"
      >
        -
      </Button>
      <span className="font-mono text-slate-400 w-10 text-center">{zoom}x</span>
      <Button
        size="sm"
        onClick={() =>
          onZoomChange(Math.min(4, Number((zoom + 0.5).toFixed(1))))
        }
        disabled={zoom >= 4}
        title="Zoom in"
      >
        +
      </Button>
    </div>
  </div>
);