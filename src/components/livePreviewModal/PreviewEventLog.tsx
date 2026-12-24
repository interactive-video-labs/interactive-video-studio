import React from 'react';
import type { PreviewDecisionRecord } from '../../types/previewTypes';
import { FormField, InsetCard } from '../ui';

interface PreviewEventLogProps {
  events: PreviewDecisionRecord[];
}

export const PreviewEventLog: React.FC<PreviewEventLogProps> = ({ events }) => (
  <FormField
    label={`Player State & Decision Log (${events.length})`}
    labelClassName="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
  >
    <InsetCard className="p-2.5 font-mono text-[11px] text-slate-300 max-h-36 overflow-y-auto space-y-1">
      {events.map((ev, idx) => (
        <div key={`${ev.timestamp}-${idx}`}>
          <span className="text-slate-500">[{ev.timestamp}]</span>{' '}
          <span className="text-indigo-300">{ev.event}</span>{' '}
          <span className="text-slate-400">({ev.segmentId})</span> — {ev.detail}
        </div>
      ))}
    </InsetCard>
  </FormField>
);