import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  IVLabsCuePoint,
  IVLabsEventName,
  IVLabsPlayerState,
  IVLabsProjectBundle,
  IVLabsSegment,
} from '../schema/ivlabsSchema';

export interface PreviewDecisionRecord {
  timestamp: string;
  event: IVLabsEventName;
  segmentId: string;
  cueId?: string;
  interactionType?: IVLabsCuePoint['interactionType'];
  detail: string;
  targetSegmentId?: string;
}

export interface LivePreviewModalProps {
  open: boolean;
  bundle: IVLabsProjectBundle;
  initialSegmentId?: string;
  onClose: () => void;
  onRecordDecision?: (record: PreviewDecisionRecord) => void | Promise<void>;
}

const CUE_TRIGGER_TOLERANCE_SEC = 0.35;

function nowIsoShort(): string {
  return new Date().toISOString().slice(11, 19);
}

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  open,
  bundle,
  initialSegmentId,
  onClose,
  onRecordDecision,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const entryId = initialSegmentId || bundle.entrySegmentId || bundle.segments[0]?.id || '';
  const [currentSegmentId, setCurrentSegmentId] = useState<string>(entryId);
  const [playerState, setPlayerState] = useState<IVLabsPlayerState>('idle');
  const [activeCue, setActiveCue] = useState<IVLabsCuePoint | null>(null);
  const [triggeredCueIds, setTriggeredCueIds] = useState<Set<string>>(new Set());
  const [textAnswer, setTextAnswer] = useState('');
  const [events, setEvents] = useState<PreviewDecisionRecord[]>([]);
  const [autoPauseOnCue, setAutoPauseOnCue] = useState(true);

  const currentSegment: IVLabsSegment | null = useMemo(
    () => bundle.segments.find((s) => s.id === currentSegmentId) ?? bundle.segments[0] ?? null,
    [bundle.segments, currentSegmentId]
  );

  const segmentCues = useMemo(
    () =>
      bundle.cues
        .filter((c) => c.segmentId === currentSegment?.id)
        .sort((a, b) => a.time - b.time),
    [bundle.cues, currentSegment?.id]
  );

  const appendEvent = (record: Omit<PreviewDecisionRecord, 'timestamp'>) => {
    const full: PreviewDecisionRecord = { ...record, timestamp: nowIsoShort() };
    setEvents((prev) => [...prev, full]);
    void onRecordDecision?.(full);
  };

  // Reset run whenever modal opens
  useEffect(() => {
    if (!open) return;
    const startId = initialSegmentId || bundle.entrySegmentId || bundle.segments[0]?.id || '';
    setCurrentSegmentId(startId);
    setPlayerState('idle');
    setActiveCue(null);
    setTriggeredCueIds(new Set());
    setTextAnswer('');
    setEvents([
      {
        timestamp: nowIsoShort(),
        event: 'PLAYER_LOADED',
        segmentId: startId,
        detail: `Loaded bundle v${bundle.version} (${bundle.segments.length} segments, ${bundle.cues.length} cues)`,
      },
    ]);
  }, [open, initialSegmentId, bundle.entrySegmentId, bundle.version, bundle.segments.length, bundle.cues.length]);

  // Sync <video> source when switching segments
  useEffect(() => {
    if (!open || !currentSegment || !videoRef.current) return;
    const vid = videoRef.current;
    if (vid.src !== currentSegment.videoUrl) {
      vid.src = currentSegment.videoUrl;
      vid.currentTime = 0;
      vid.load();
    }
    setActiveCue(null);
    setTriggeredCueIds(new Set());
  }, [open, currentSegment]);

  if (!open) return null;

  const triggerCue = (cue: IVLabsCuePoint) => {
    setTriggeredCueIds((prev) => new Set(prev).add(cue.id));
    setActiveCue(cue);
    setTextAnswer('');
    setPlayerState('waitingForInteraction');

    if (autoPauseOnCue && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }

    appendEvent({
      event: 'CUE_TRIGGERED',
      segmentId: cue.segmentId,
      cueId: cue.id,
      interactionType: cue.interactionType,
      detail: `${cue.time}s — "${cue.prompt}"`,
    });
  };

  const handleTimeUpdate = (currentTime: number) => {
    if (playerState === 'waitingForInteraction') return;

    const match = segmentCues.find(
      (cue) =>
        !triggeredCueIds.has(cue.id) &&
        Math.abs(currentTime - cue.time) <= CUE_TRIGGER_TOLERANCE_SEC &&
        currentTime >= cue.time - 0.1
    );

    if (match) {
      triggerCue(match);
    }
  };

  const transitionToSegment = (targetSegmentId: string, reason: string) => {
    const exists = bundle.segments.some((s) => s.id === targetSegmentId);
    if (!exists) {
      appendEvent({
        event: 'ERROR',
        segmentId: currentSegment?.id ?? '',
        detail: `Broken transition target "${targetSegmentId}" (${reason})`,
      });
      return;
    }

    setActiveCue(null);
    setCurrentSegmentId(targetSegmentId);
    setPlayerState('playing');

    requestAnimationFrame(() => {
      void videoRef.current?.play().catch(() => undefined);
    });
  };

  const completeChoice = (optionId: string, label: string, targetSegmentId?: string) => {
    if (!activeCue) return;
    const cue = activeCue;

    appendEvent({
      event: 'INTERACTION_COMPLETED',
      segmentId: cue.segmentId,
      cueId: cue.id,
      interactionType: cue.interactionType,
      detail: `Selected "${label}" (${optionId})`,
      targetSegmentId,
    });

    setActiveCue(null);

    if (cue.interactionType === 'choice-video-segment-change' && targetSegmentId) {
      transitionToSegment(targetSegmentId, `cue ${cue.id}`);
      return;
    }

    setPlayerState('playing');
    void videoRef.current?.play().catch(() => undefined);
  };

  const completeText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCue) return;
    const cue = activeCue;
    const trimmed = textAnswer.trim();

    appendEvent({
      event: 'INTERACTION_COMPLETED',
      segmentId: cue.segmentId,
      cueId: cue.id,
      interactionType: 'text',
      detail: `Submitted "${trimmed}"`,
    });

    setActiveCue(null);
    setTextAnswer('');
    setPlayerState('playing');
    void videoRef.current?.play().catch(() => undefined);
  };

  const resetRun = () => {
    const startId = bundle.entrySegmentId || bundle.segments[0]?.id || '';
    setCurrentSegmentId(startId);
    setPlayerState('idle');
    setActiveCue(null);
    setTriggeredCueIds(new Set());
    setEvents([
      {
        timestamp: nowIsoShort(),
        event: 'PLAYER_LOADED',
        segmentId: startId,
        detail: 'Reset preview session to entry segment',
      },
    ]);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.pause();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              Live Player Preview
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-indigo-300">
              state: {playerState}
            </span>
            {currentSegment && (
              <span className="text-xs text-slate-400 truncate">
                {currentSegment.title} ({currentSegment.id})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPauseOnCue}
                onChange={(e) => setAutoPauseOnCue(e.target.checked)}
              />
              Pause on cue
            </label>
            <button
              type="button"
              onClick={resetRun}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-slate-400 hover:text-white"
              aria-label="Close live preview"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 overflow-y-auto text-xs">
          {!currentSegment ? (
            <div className="text-slate-400">No segments available in this bundle.</div>
          ) : (
            <>
              <div className="relative bg-black rounded overflow-hidden">
                <video
                  ref={videoRef}
                  controls
                  className="w-full max-h-64 object-contain"
                  onPlay={() => {
                    if (playerState !== 'waitingForInteraction') {
                      setPlayerState('playing');
                    }
                    appendEvent({
                      event: 'VIDEO_STARTED',
                      segmentId: currentSegment.id,
                      detail: `Playing ${currentSegment.title}`,
                    });
                  }}
                  onPause={() => {
                    if (playerState === 'playing') {
                      setPlayerState('idle');
                    }
                    appendEvent({
                      event: 'VIDEO_PAUSED',
                      segmentId: currentSegment.id,
                      detail: `Paused at ${(videoRef.current?.currentTime ?? 0).toFixed(1)}s`,
                    });
                  }}
                  onEnded={() => {
                    appendEvent({
                      event: 'VIDEO_ENDED',
                      segmentId: currentSegment.id,
                      detail: `Ended ${currentSegment.title}`,
                    });
                    if (currentSegment.nextSegmentId) {
                      transitionToSegment(currentSegment.nextSegmentId, 'nextSegmentId');
                    } else {
                      setPlayerState('idle');
                    }
                  }}
                  onTimeUpdate={(e) => handleTimeUpdate(e.currentTarget.currentTime)}
                />

                {/* Interaction Overlay */}
                {activeCue && (
                  <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-indigo-500/70 rounded-lg p-4 max-w-md w-full space-y-3 shadow-xl">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                        <span>CUE @{activeCue.time}s</span>
                        <span>{activeCue.interactionType}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-100">
                        {activeCue.prompt}
                      </div>

                      {activeCue.interactionType === 'text' ? (
                        <form onSubmit={completeText} className="flex gap-2">
                          <input
                            type="text"
                            required
                            value={textAnswer}
                            onChange={(e) => setTextAnswer(e.target.value)}
                            placeholder={activeCue.placeholder || 'Enter your response...'}
                            className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                          >
                            Submit
                          </button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {(activeCue.options ?? []).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                completeChoice(opt.id, opt.label, opt.targetSegmentId)
                              }
                              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 border border-slate-700 text-slate-100"
                            >
                              {opt.label}
                              {opt.targetSegmentId ? ` → ${opt.targetSegmentId}` : ''}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Segment Cues Quick-Trigger Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400">Segment cues:</span>
                  {segmentCues.length === 0 ? (
                    <span className="text-slate-500">None</span>
                  ) : (
                    segmentCues.map((cue) => (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() => {
                          if (videoRef.current) videoRef.current.currentTime = cue.time;
                          triggerCue(cue);
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono text-[11px]"
                      >
                        Test @{cue.time}s ({cue.interactionType})
                      </button>
                    ))
                  )}
                </div>

                {currentSegment.nextSegmentId && (
                  <button
                    type="button"
                    onClick={() =>
                      transitionToSegment(currentSegment.nextSegmentId!, 'manual next')
                    }
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                  >
                    Next → {currentSegment.nextSegmentId}
                  </button>
                )}
              </div>
            </>
          )}

          {/* Event & Decision Log */}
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
        </div>
      </div>
    </div>
  );
};