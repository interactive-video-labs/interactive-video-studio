import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const LEFT_GUTTER_PX = 128;

function formatSec(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  return `${safe.toFixed(1)}s`;
}

function interactionBadgeClasses(
  type: IVLabsCuePoint['interactionType'],
  isSelected: boolean
): string {
  if (isSelected) {
    return 'bg-indigo-600 text-white border-indigo-400 font-semibold shadow';
  }
  switch (type) {
    case 'choice-video-segment-change':
      return 'bg-teal-950 text-teal-200 border-teal-500 hover:bg-teal-900';
    case 'choice':
      return 'bg-cyan-950 text-cyan-200 border-cyan-600 hover:bg-cyan-900';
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
  const laneRef = useRef<HTMLDivElement | null>(null);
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

  const clientXToTime = useCallback(
    (clientX: number): number => {
      const el = laneRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return Number((ratio * duration).toFixed(1));
    },
    [duration]
  );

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
  }, [draggingCueId, clientXToTime, onUpdateCueTime]);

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
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="font-semibold text-slate-100 shrink-0">Timeline Track</h3>
          <span className="text-slate-400 font-mono truncate">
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
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100"
            title="Zoom out"
          >
            -
          </button>
          <span className="font-mono text-slate-400 w-10 text-center">{zoom}x</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100"
            title="Zoom in"
          >
            +
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Track Canvas */}
      <div className="overflow-x-auto rounded border border-slate-800 bg-slate-950">
        <div
          style={{
            width: `calc(${LEFT_GUTTER_PX}px + ${zoom * 100}% - ${LEFT_GUTTER_PX / zoom}px)`,
            minWidth: '100%',
          }}
          className="relative select-none"
        >
          {/* Time Ruler (aligned to lane, not gutter) */}
          <div className="flex border-b border-slate-800 bg-slate-900/70 h-6 text-[10px] font-mono text-slate-400">
            <div
              style={{ width: LEFT_GUTTER_PX }}
              className="shrink-0 border-r border-slate-800 px-2 flex items-center text-slate-500"
            >
              Time
            </div>
            <div className="relative flex-1">
              {rulerTicks.map((tick) => {
                const pct = Math.min(100, Math.max(0, (tick / duration) * 100));
                const edgeShift =
                  pct === 0 ? 'translate-x-0' : pct === 100 ? '-translate-x-full' : '-translate-x-1/2';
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

          {/* Tracks + Shared Playhead Overlay */}
          <div className="relative flex">
            {/* Sticky Left Gutter */}
            <div
              style={{ width: LEFT_GUTTER_PX }}
              className="shrink-0 border-r border-slate-800 bg-slate-900/40 z-10"
            >
              <div className="h-[42px] px-2 py-1.5 text-[11px] text-slate-400 border-b border-slate-800/80 flex items-center">
                Segment
              </div>
              <div className="h-[62px] px-2 py-2 text-[11px] text-slate-400 flex flex-col justify-center">
                <div>Cues</div>
                <div className="text-[10px] text-slate-500">Drag to retime</div>
              </div>
            </div>

            {/* Seekable Lane */}
            <div
              ref={laneRef}
              className="relative flex-1 min-w-0 cursor-crosshair"
              onClick={(e) => {
                if (draggingCueId) return;
                onSeek(clientXToTime(e.clientX));
              }}
            >
              {/* Playhead Scrubber Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-400 z-30 pointer-events-none"
                style={{ left: `${playheadPct}%` }}
              />

              {/* Track 1: Segment Bar */}
              <div className="h-[42px] border-b border-slate-800/80 p-1.5">
                <div className="h-full rounded bg-slate-800 border border-slate-700 px-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-100">
                  <span className="truncate">{segment.title}</span>
                  {segment.nextSegmentId && (
                    <span className="font-mono text-[10px] text-emerald-300 shrink-0">
                      → {segment.nextSegmentId}
                    </span>
                  )}
                </div>
              </div>

              {/* Track 2: Timestamp & Subtitle Cues */}
              <div className="h-[62px] relative">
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
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-2 py-1 rounded border text-[10px] font-mono z-20 cursor-grab active:cursor-grabbing whitespace-nowrap ${interactionBadgeClasses(
                        cue.interactionType,
                        isSelected
                      )}`}
                    >
                      <span>{formatSec(cue.time)}</span>
                      {cue.subtitleMatch && (
                        <span className="ml-1 text-indigo-300" title="Subtitle-linked cue">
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
                    ? 'bg-indigo-950/90 border-indigo-400 text-indigo-100'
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
                    className="ml-0.5 text-slate-500 hover:text-rose-400"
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