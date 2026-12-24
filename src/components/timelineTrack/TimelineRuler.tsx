import React from 'react';
import { LEFT_GUTTER_PX } from '../../types/timelineTypes';

interface TimelineRulerProps {
  ticks: number[];
  duration: number;
}

export const TimelineRuler: React.FC<TimelineRulerProps> = ({
  ticks,
  duration,
}) => (
  <div className="flex border-b border-slate-800 bg-slate-900/70 h-6 text-[10px] font-mono text-slate-400">
    <div
      style={{ width: LEFT_GUTTER_PX }}
      className="shrink-0 border-r border-slate-800 px-2 flex items-center text-slate-500"
    >
      Time
    </div>
    <div className="relative flex-1">
      {ticks.map((tick) => {
        const pct = Math.min(100, Math.max(0, (tick / duration) * 100));
        const edgeShift =
          pct === 0
            ? 'translate-x-0'
            : pct === 100
              ? '-translate-x-full'
              : '-translate-x-1/2';
        return (
          <div
            key={tick}
            style={{ left: `${pct}%` }}
            className={`absolute top-0 bottom-0 ${edgeShift} flex flex-col items-center justify-end pb-0.5`}
          >
            <span>{tick}s</span>
          </div>
        );
      })}
    </div>
  </div>
);