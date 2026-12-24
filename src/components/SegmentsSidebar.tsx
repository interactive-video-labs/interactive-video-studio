import React from 'react';
import type { IVLabsSegment } from '../schema/ivlabsSchema';

interface SegmentsSidebarProps {
  segments: IVLabsSegment[];
  activeSegment: IVLabsSegment | null;
  entrySegmentId: string;
  onSelectSegment: (segmentId: string) => void;
  onAddSegment: () => void;
  onDeleteSegment: (segmentId: string) => void;
  onUpdateSegment: (segmentId: string, patch: Partial<IVLabsSegment>) => void;
}

export const SegmentsSidebar: React.FC<SegmentsSidebarProps> = ({
  segments,
  activeSegment,
  entrySegmentId,
  onSelectSegment,
  onAddSegment,
  onDeleteSegment,
  onUpdateSegment,
}) => (
  <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 p-3 flex flex-col gap-3 overflow-y-auto">
    <div className="flex items-center justify-between">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Segments ({segments.length})
      </h2>
      <button
        type="button"
        onClick={onAddSegment}
        className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
      >
        + Add
      </button>
    </div>

    <div className="space-y-1.5">
      {segments.map((seg) => {
        const isSelected = seg.id === activeSegment?.id;
        const isEntry = seg.id === entrySegmentId;
        return (
          <div
            key={seg.id}
            onClick={() => onSelectSegment(seg.id)}
            className={`p-2.5 rounded border cursor-pointer flex items-center justify-between gap-2 ${
              isSelected
                ? 'bg-slate-800 border-indigo-500'
                : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{seg.title}</div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
                <span>{seg.id}</span>
                {isEntry && (
                  <span className="text-indigo-300 bg-indigo-950/80 px-1.5 rounded">
                    entry
                  </span>
                )}
              </div>
            </div>
            {segments.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSegment(seg.id);
                }}
                className="text-xs text-slate-400 hover:text-red-400 px-1.5 py-0.5"
                title="Delete segment"
              >
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>

    {activeSegment && (
      <div className="border-t border-slate-800 pt-3 space-y-2.5 text-xs">
        <div className="font-semibold text-slate-300">Segment Properties</div>
        <label className="block space-y-1">
          <span className="text-slate-400">Title</span>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
            value={activeSegment.title}
            onChange={(e) =>
              onUpdateSegment(activeSegment.id, { title: e.target.value })
            }
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-slate-400">Duration (s)</span>
            <input
              type="number"
              min={1}
              step={0.5}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
              value={activeSegment.duration ?? ''}
              onChange={(e) =>
                onUpdateSegment(activeSegment.id, {
                  duration: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-400">Next Segment</span>
            <select
              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
              value={activeSegment.nextSegmentId ?? ''}
              onChange={(e) =>
                onUpdateSegment(activeSegment.id, {
                  nextSegmentId: e.target.value || undefined,
                })
              }
            >
              <option value="">None (end)</option>
              {segments
                .filter((s) => s.id !== activeSegment.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </div>
    )}
  </aside>
);