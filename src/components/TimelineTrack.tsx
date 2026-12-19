import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { IVLabsCuePoint, IVLabsSegment } from '../schema/ivlabsSchema';

export interface TimelineTrackProps {
  segment: IVLabsSegment | null;
  cues: IVLabsCuePoint[];
  selectedCueId: string | null;
  playheadTime: number;
  fallbackDuration?: number;
  onSeek: (seconds: number) => void;
  onSelectCue: (cueId: string) => void;
  onUpdateCueTime: (cueId: string, time: number) => void;
  onAddCueAtTime: (time: number) => void;
  onDeleteCue?: (cueId: string) => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  return `${safe.toFixed(1)}s`;
}

function interactionBadgeClasses(
  type: IVLabsCuePoint['interactionType'],
  isSelected: boolean
): string {
  if (isSelected) {
    return 'bg-amber-400 text-slate-950 border-amber-200 font-semibold shadow';
  }
  switch (type) {
    case 'choice-video-segment-change':
      return 'bg-indigo-950 text-indigo-200 border-indigo-500 hover:bg-indigo-900';
    case 'choice':
      return 'bg-violet-950 text-violet-200 border-violet-500 hover:bg-violet-900';
    case 'text':
      return 'bg-emerald-950 text-emerald-200 border-emerald-500 hover:bg-emerald-900';
  }
}

export const TimelineTrack: React.FC<TimelineTrackProps> = ({
  segment,
  cues,
  selectedCueId,
  playheadTime,
  fallbackDuration = 20,
  onSeek,
  onSelectCue,
  onUpdateCueTime,
  onAddCueAtTime,
  onDeleteCue,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [draggingCueId, setDraggingCueId] = useState<string | null>(null);

  const duration = useMemo(() => {
    if (typeof segment?.duration === 'number' && segment.duration > 0) {
      return segment.duration;
    }
    const maxCueTime = cues.reduce((max, c) => Math.max(max, c.time), 0);
    return Math.max(fallbackDuration, maxCueTime + 2);
  }, [segment?.duration, cues, fallbackDuration]);

  const sortedCues = useMemo(
    () => [...cues].sort((a, b) => a.time - b.time),
    [cues]
  );

  const rulerTicks = useMemo(() => {
    const step = duration <= 15 ? 1 : duration <= 60 ? 5 : 10;
    const ticks: number[] = [];
    for (let t = 0; t <= duration; t += step) {
      ticks.push(Number(t.toFixed(1)));
    }
    return ticks;
  }, [duration]);

  const clientXToTime = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Number((ratio * duration).toFixed(1));
  };

  useEffect(() => {
    if (!draggingCueId) return;

    const handleMove = (e: MouseEvent) => {
      onUpdateCueTime(draggingCueId, clientXToTime(e.clientX));
    };

    const handleUp = () => {
      setDraggingCueId(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [draggingCueId, duration, onUpdateCueTime]);

  if (!segment) {
    return (
      <section className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-400">
        No segment selected for timeline editing.
      </section>
    );
  }

  const playheadPct = Math.min(100, Math.max(0, (playheadTime / duration) * 100));

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-200">Timeline Track</h3>
          <span className="text-slate-400 font-mono">
            {segment.title} ({formatSec(duration)})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddCueAtTime(Number(playheadTime.toFixed(1)))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100"
          >
            + Cue @ {formatSec(playheadTime)}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            title="Zoom out"
          >
            -
          </button>
          <span className="font-mono text-slate-400 w-10 text-center">{zoom}x</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Track Canvas */}
      <div className="overflow-x-auto rounded border border-slate-800 bg-slate-950">
        <div
          ref={trackRef}
          style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
          className="relative select-none"
          onClick={(e) => {
            if (draggingCueId) return;
            onSeek(clientXToTime(e.clientX));
          }}
        >
          {/* Time Ruler */}
          <div className="relative h-6 border-b border-slate-800 bg-slate-900/60 text-[10px] font-mono text-slate-400">
            {rulerTicks.map((tick) => {
              const pct = (tick / duration) * 100;
              return (
                <div
                  key={tick}
                  style={{ left: `${pct}%` }}
                  className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-end pb-0.5"
                >
                  <span>{tick}s</span>
                </div>
              );
            })}
          </div>

          {/* Playhead Scrubber Line */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-indigo-400 z-30 pointer-events-none"
            style={{ left: `${playheadPct}%` }}
          />

          {/* Track 1: Segment Bar */}
          <div className="grid grid-cols-12 border-b border-slate-800/80 min-h-[34px]">
            <div className="col-span-2 px-2 py-1.5 text-[11px] text-slate-400 border-r border-slate-800/80 truncate">
              Segment
            </div>
            <div className="col-span-10 relative p-1">
              <div className="h-full rounded bg-slate-800/90 border border-slate-700 px-2 flex items-center justify-between text-[11px] text-slate-200">
                <span className="truncate">{segment.title}</span>
                {segment.nextSegmentId && (
                  <span className="font-mono text-[10px] text-emerald-300">
                    → {segment.nextSegmentId}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Track 2: Timestamp & Subtitle Cues */}
          <div className="grid grid-cols-12 min-h-[54px]">
            <div className="col-span-2 px-2 py-2 text-[11px] text-slate-400 border-r border-slate-800/80">
              <div>Cues</div>
              <div className="text-[10px] text-slate-500">Drag to retime</div>
            </div>
            <div className="col-span-10 relative">
              {sortedCues.map((cue) => {
                const pct = Math.min(100, Math.max(0, (cue.time / duration) * 100));
                const isSelected = cue.id === selectedCueId;
                return (
                  <button
                    key={cue.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onSelectCue(cue.id);
                      setDraggingCueId(cue.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCue(cue.id);
                    }}
                    style={{ left: `${pct}%` }}
                    title={`${formatSec(cue.time)} · ${cue.interactionType}${
                      cue.subtitleMatch ? ` · subtitle: "${cue.subtitleMatch}"` : ''
                    } · ${cue.prompt}`}
                    className={`absolute top-2 -translate-x-1/2 px-2 py-1 rounded border text-[10px] font-mono z-20 cursor-grab active:cursor-grabbing whitespace-nowrap ${interactionBadgeClasses(
                      cue.interactionType,
                      isSelected
                    )}`}
                  >
                    <span>{formatSec(cue.time)}</span>
                    {cue.subtitleMatch && (
                      <span className="ml-1 text-cyan-300" title="Subtitle-linked cue">
                        CC
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Compact Cue Table / Quick Jump */}
      {sortedCues.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {sortedCues.map((cue) => {
            const isSelected = cue.id === selectedCueId;
            return (
              <div
                key={cue.id}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
                  isSelected
                    ? 'bg-indigo-950/90 border-indigo-500 text-indigo-100'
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
                    className="ml-0.5 text-slate-500 hover:text-red-400"
                    title="Delete cue"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};