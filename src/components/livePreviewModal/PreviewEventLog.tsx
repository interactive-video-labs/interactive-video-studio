import React from 'react';
import type { PreviewDecisionRecord } from '../../types/previewTypes';

interface PreviewEventLogProps {
  events: PreviewDecisionRecord[];
}

export const PreviewEventLog: React.FC<PreviewEventLogProps> = ({ events }) => (
  <div className="space-y-1">
    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
      Player State & Decision Log ({events.length})
    </div>
    <div className="bg-slate-950 border border-slate-800 rounded p-2.5 font-mono text-[11px] text-slate-300 max-h-36 overflow-y-auto space-y-1">
      {events.map((ev, idx) => (
        <div key={`${ev.timestamp}-${idx}`}>
          <span className="text-slate-500">[{ev.timestamp}]</span>{' '}
          <span className="text-indigo-300">{ev.event}</span>{' '}
          <span className="text-slate-400">({ev.segmentId})</span> — {ev.detail}
        </div>
      ))}
    </div>
  </div>
);