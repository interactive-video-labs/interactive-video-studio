import { useEffect, useMemo, useRef, useState } from 'react';
import type { IVLabsSegment } from '../../schema/ivlabsSchema';

interface UseVideoScrubberStateParams {
  segment: IVLabsSegment | null;
  playheadTime: number;
  onSeek: (seconds: number) => void;
  onDetectedDuration?: (segmentId: string, duration: number) => void;
}

export function useVideoScrubberState({
  segment,
  playheadTime,
  onSeek,
  onDetectedDuration,
}: UseVideoScrubberStateParams) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const mediaKey = `${segment?.id ?? ''}:${segment?.videoUrl ?? ''}`;
  const [trackedMediaKey, setTrackedMediaKey] = useState(mediaKey);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [customUrlDraft, setCustomUrlDraft] = useState(segment?.videoUrl ?? '');

  if (mediaKey !== trackedMediaKey) {
    setTrackedMediaKey(mediaKey);
    setMediaDuration(null);
    setIsPlaying(false);
    setLoadError(false);
    setCustomUrlDraft(segment?.videoUrl ?? '');
  }

  // Sync external HTMLVideoElement src and playbackRate
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !segment) return;
    if (vid.getAttribute('src') !== segment.videoUrl) {
      vid.src = segment.videoUrl;
      vid.load();
    }
  }, [segment?.id, segment?.videoUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const effectiveDuration = useMemo(() => {
    if (typeof mediaDuration === 'number' && mediaDuration > 0) {
      return mediaDuration;
    }
    if (typeof segment?.duration === 'number' && segment.duration > 0) {
      return segment.duration;
    }
    return 20;
  }, [mediaDuration, segment?.duration]);

  const clampedPlayhead = Math.min(
    effectiveDuration,
    Math.max(0, Number.isFinite(playheadTime) ? playheadTime : 0)
  );

  const togglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      await vid.play().catch(() => undefined);
    } else {
      vid.pause();
    }
  };

  const stepBy = (delta: number) => {
    const next = Math.max(
      0,
      Math.min(effectiveDuration, clampedPlayhead + delta)
    );
    onSeek(next);
    if (videoRef.current) {
      videoRef.current.currentTime = next;
    }
  };

  const scrubTo = (next: number) => {
    onSeek(next);
    if (videoRef.current) {
      videoRef.current.currentTime = next;
    }
  };

  const handleLoadedMetadata = (duration: number) => {
    if (!segment || !Number.isFinite(duration) || duration <= 0) return;
    const rounded = Number(duration.toFixed(1));
    setMediaDuration(rounded);
    setLoadError(false);
    if (segment.duration !== rounded) {
      onDetectedDuration?.(segment.id, rounded);
    }
  };

  return {
    videoRef,
    isPlaying,
    setIsPlaying,
    playbackRate,
    setPlaybackRate,
    loadError,
    setLoadError,
    customUrlDraft,
    setCustomUrlDraft,
    effectiveDuration,
    clampedPlayhead,
    togglePlay,
    stepBy,
    scrubTo,
    handleLoadedMetadata,
  };
}