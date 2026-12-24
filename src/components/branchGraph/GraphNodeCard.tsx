import React from 'react';
import type { GraphNodePosition, IVLabsSegment } from '../../schema/ivlabsSchema';
import { NODE_HEIGHT, NODE_WIDTH, type SegmentIssueCounts } from '../../types/graphTypes';

interface GraphNodeCardProps {
  segment: IVLabsSegment;
  position: GraphNodePosition;
  isSelected: boolean;
  isEntry: boolean;
  cueCount: number;
  issues?: SegmentIssueCounts;
  onStartDrag: (segmentId: string) => void;
}

export const GraphNodeCard: React.FC<GraphNodeCardProps> = ({
  segment,
  position,
  isSelected,
  isEntry,
  cueCount,
  issues,
  onStartDrag,
}) => {
  const ringClass = issues?.errors
    ? 'ring-2 ring-red-500/80'
    : issues?.warnings
      ? 'ring-1 ring-amber-400/70'
      : '';

  return (
    <div
      onMouseDown={() => onStartDrag(segment.id)}
      style={{
        left: position.x,
        top: position.y,
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
      }}
      className={`absolute rounded-md px-3 py-2 border cursor-grab active:cursor-grabbing select-none transition-colors ${
        isSelected
          ? 'bg-slate-800 border-indigo-400 shadow-lg'
          : 'bg-slate-900/95 border-slate-700 hover:border-slate-500'
      } ${ringClass}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold text-slate-100 truncate">
          {segment.title}
        </span>
        {isEntry && (
          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
            entry
          </span>
        )}
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
        <span className="truncate">{segment.id}</span>
        <span>
          {cueCount} cue{cueCount === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
};