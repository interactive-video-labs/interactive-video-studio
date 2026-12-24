import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  IVLabsCuePoint,
  IVLabsEventName,
  IVLabsPlayerState,
  IVLabsProjectBundle,
  IVLabsSegment,
} from '../../schema/ivlabsSchema';
import {
  CUE_TRIGGER_TOLERANCE_SEC,
  type PreviewDecisionRecord,
} from '../../types/previewTypes';
import { nowIsoShort } from './previewTime';

interface UsePreviewSessionParams {
  open: boolean;
  bundle: IVLabsProjectBundle;
  initialSegmentId?: string;
  onRecordDecision?: (record: PreviewDecisionRecord) => void | Promise<void>;
}

export function usePreviewSession({
  open,
  bundle,
  initialSegmentId,
  onRecordDecision,
}: UsePreviewSessionParams) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const entryId =
    initialSegmentId || bundle.entrySegmentId || bundle.segments[0]?.id || '';
  const sessionKey = `${open ? 'open' : 'closed'}:${entryId}:${bundle.version}:${bundle.segments.length}:${bundle.cues.length}`;

  const [trackedSessionKey, setTrackedSessionKey] = useState(sessionKey);
  const [currentSegmentId, setCurrentSegmentId] = useState<string>(entryId);
  const [playerState, setPlayerState] = useState<IVLabsPlayerState>('idle');
  const [activeCue, setActiveCue] = useState<IVLabsCuePoint | null>(null);
  const [triggeredCueIds, setTriggeredCueIds] = useState<Set<string>>(
    () => new Set()
  );
  const [textAnswer, setTextAnswer] = useState('');
  const [events, setEvents] = useState<PreviewDecisionRecord[]>(() =>
    open
      ? [
          {
            timestamp: nowIsoShort(),
            event: 'PLAYER_LOADED',
            segmentId: entryId,
            detail: `Loaded bundle v${bundle.version} (${bundle.segments.length} segments, ${bundle.cues.length} cues)`,
          },
        ]
      : []
  );
  const [autoPauseOnCue, setAutoPauseOnCue] = useState(true);

  if (sessionKey !== trackedSessionKey) {
    setTrackedSessionKey(sessionKey);
    setCurrentSegmentId(entryId);
    setPlayerState('idle');
    setActiveCue(null);
    setTriggeredCueIds(new Set());
    setTextAnswer('');
    setEvents(
      open
        ? [
            {
              timestamp: nowIsoShort(),
              event: 'PLAYER_LOADED',
              segmentId: entryId,
              detail: `Loaded bundle v${bundle.version} (${bundle.segments.length} segments, ${bundle.cues.length} cues)`,
            },
          ]
        : []
    );
  }

  const currentSegment: IVLabsSegment | null = useMemo(
    () =>
      bundle.segments.find((s) => s.id === currentSegmentId) ??
      bundle.segments[0] ??
      null,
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

  // Sync <video> source when switching segments (external DOM media element)
  useEffect(() => {
    if (!open || !currentSegment || !videoRef.current) return;
    const vid = videoRef.current;
    if (vid.src !== currentSegment.videoUrl) {
      vid.src = currentSegment.videoUrl;
      vid.currentTime = 0;
      vid.load();
    }
  }, [open, currentSegment]);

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
        event: 'ERROR' as IVLabsEventName,
        segmentId: currentSegment?.id ?? '',
        detail: `Broken transition target "${targetSegmentId}" (${reason})`,
      });
      return;
    }

    setActiveCue(null);
    setTriggeredCueIds(new Set());
    setCurrentSegmentId(targetSegmentId);
    setPlayerState('playing');

    requestAnimationFrame(() => {
      void videoRef.current?.play().catch(() => undefined);
    });
  };

  const completeChoice = (
    optionId: string,
    label: string,
    targetSegmentId?: string
  ) => {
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

    if (
      cue.interactionType === 'choice-video-segment-change' &&
      targetSegmentId
    ) {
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
    const startId =
      bundle.entrySegmentId || bundle.segments[0]?.id || '';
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
        detail: 'Reset preview session to entry segment',
      },
    ]);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.pause();
    }
  };

  const handleVideoPlay = () => {
    if (!currentSegment) return;
    if (playerState !== 'waitingForInteraction') {
      setPlayerState('playing');
    }
    appendEvent({
      event: 'VIDEO_STARTED',
      segmentId: currentSegment.id,
      detail: `Playing ${currentSegment.title}`,
    });
  };

  const handleVideoPause = () => {
    if (!currentSegment) return;
    if (playerState === 'playing') {
      setPlayerState('idle');
    }
    appendEvent({
      event: 'VIDEO_PAUSED',
      segmentId: currentSegment.id,
      detail: `Paused at ${(videoRef.current?.currentTime ?? 0).toFixed(1)}s`,
    });
  };

  const handleVideoEnded = () => {
    if (!currentSegment) return;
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
  };

  const testCueAtTime = (cue: IVLabsCuePoint) => {
    if (videoRef.current) videoRef.current.currentTime = cue.time;
    triggerCue(cue);
  };

  return {
    videoRef,
    currentSegment,
    segmentCues,
    playerState,
    activeCue,
    textAnswer,
    setTextAnswer,
    events,
    autoPauseOnCue,
    setAutoPauseOnCue,
    handleTimeUpdate,
    transitionToSegment,
    completeChoice,
    completeText,
    resetRun,
    handleVideoPlay,
    handleVideoPause,
    handleVideoEnded,
    testCueAtTime,
  };
}