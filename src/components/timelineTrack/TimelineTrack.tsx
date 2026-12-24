import React, { useMemo, useRef, useState } from 'react';
import { CueQuickJumpBar } from './CueQuickJumpBar';
import {
  buildRulerTicks,
  formatSec,
  interactionBadgeClasses,
  resolveSegmentDuration,
} from './timelineFormat';
import { LEFT_GUTTER_PX, type TimelineTrackProps } from '../../types/timelineTypes';
import { TimelineHeader } from './TimelineHeader';
import { TimelineRuler } from './TimelineRuler';
import { useCueDrag } from './useCueDrag';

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

  const duration = useMemo(
    () => resolveSegmentDuration(segment, cues, fallbackDuration),
    [segment, cues, fallbackDuration]
  );

  const sortedCues = useMemo(
    () => [...cues].sort((a, b) => a.time - b.time),
    [cues]
  );

  const rulerTicks = useMemo(() => buildRulerTicks(duration), [duration]);

  const { draggingCueId, setDraggingCueId, clientXToTime } = useCueDrag({
    laneRef,
    duration,
    onUpdateCueTime,
  });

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
      <TimelineHeader
        segment={segment}
        duration={duration}
        playheadTime={playheadTime}
        zoom={zoom}
        onAddCueAtTime={onAddCueAtTime}
        onZoomChange={setZoom}
      />

      <div className="overflow-x-auto rounded border border-slate-800 bg-slate-950">
        <div
          style={{
            width: `calc(${LEFT_GUTTER_PX}px + ${zoom * 100}% - ${LEFT_GUTTER_PX / zoom}px)`,
            minWidth: '100%',
          }}
          className="relative select-none"
        >
          <TimelineRuler ticks={rulerTicks} duration={duration} />

          <div className="relative flex">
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

            <div
              ref={laneRef}
              className="relative flex-1 min-w-0 cursor-crosshair"
              onClick={(e) => {
                if (draggingCueId) return;
                onSeek(clientXToTime(e.clientX));
              }}
            >
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-400 z-30 pointer-events-none"
                style={{ left: `${playheadPct}%` }}
              />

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

              <div className="h-[62px] relative">
                {sortedCues.map((cue) => {
                  const pct = Math.min(
                    100,
                    Math.max(0, (cue.time / duration) * 100)
                  );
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
                        cue.subtitleMatch
                          ? ` · subtitle: "${cue.subtitleMatch}"`
                          : ''
                      } · ${cue.prompt}`}
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-2 py-1 rounded border text-[10px] font-mono z-20 cursor-grab active:cursor-grabbing whitespace-nowrap ${interactionBadgeClasses(
                        cue.interactionType,
                        isSelected
                      )}`}
                    >
                      <span>{formatSec(cue.time)}</span>
                      {cue.subtitleMatch && (
                        <span
                          className="ml-1 text-indigo-300"
                          title="Subtitle-linked cue"
                        >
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

      <CueQuickJumpBar
        cues={sortedCues}
        selectedCueId={selectedCueId}
        onSeek={onSeek}
        onSelectCue={onSelectCue}
        onDeleteCue={onDeleteCue}
      />
    </section>
  );
};