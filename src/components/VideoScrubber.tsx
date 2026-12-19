import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { IVLabsSegment } from '../schema/ivlabsSchema';

export interface VideoScrubberProps {
  segment: IVLabsSegment | null;
  playheadTime: number;
  onSeek: (seconds: number) => void;
  onPlayheadChange: (seconds: number) => void;
  onAddCueAtPlayhead: () => void;
  onUpdateSegmentVideoUrl?: (segmentId: string, url: string) => void;
  onDetectedDuration?: (segmentId: string, duration: number) => void;
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  const remStr = rem < 10 ? `0${rem.toFixed(1)}` : rem.toFixed(1);
  return `${mins}:${remStr}`;
}

export const VideoScrubber: React.FC<VideoScrubberProps> = ({
  segment,
  playheadTime,
  onSeek,
  onPlayheadChange,
  onAddCueAtPlayhead,
  onUpdateSegmentVideoUrl,
  onDetectedDuration,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [mediaDuration, setMediaDuration] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [customUrlDraft, setCustomUrlDraft] = useState(segment?.videoUrl ?? '');

  // Reset per-media state when switching segments or URLs
  useEffect(() => {
    setMediaDuration(null);
    setIsPlaying(false);
    setLoadError(false);
    setCustomUrlDraft(segment?.videoUrl ?? '');
  }, [segment?.id, segment?.videoUrl]);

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
    const next = Math.max(0, Math.min(effectiveDuration, clampedPlayhead + delta));
    onSeek(next);
    if (videoRef.current) {
      videoRef.current.currentTime = next;
    }
  };

  if (!segment) {
    return (
      <section className="ivlabs-panel p-4 text-xs text-slate-400">
        Select or create a segment to scrub video and place cues.
      </section>
    );
  }

  return (
    <section className="ivlabs-panel p-3 space-y-2.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-slate-100">{segment.title}</h3>
          <p className="text-[11px] text-slate-400 font-mono">{segment.id}</p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono text-slate-300">
            {formatTime(clampedPlayhead)} / {formatTime(effectiveDuration)}
          </span>
          <button
            type="button"
            onClick={onAddCueAtPlayhead}
            className="px-2.5 py-1 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold border border-teal-300/40"
          >
            + Cue @ Playhead
          </button>
        </div>
      </div>

      {/* Video Surface */}
      <div className="relative ivlabs-canvas overflow-hidden">
        <video
          ref={videoRef}
          controls
          className="w-full max-h-64 object-contain"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setLoadError(true)}
          onTimeUpdate={(e) => onPlayheadChange(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) {
              const rounded = Number(dur.toFixed(1));
              setMediaDuration(rounded);
              setLoadError(false);
              if (segment.duration !== rounded) {
                onDetectedDuration?.(segment.id, rounded);
              }
            }
          }}
        />
        {loadError && (
          <div className="px-3 py-2 text-[11px] text-rose-300 bg-rose-950/60 border-t border-rose-800/60">
            Unable to load video metadata. Using fallback duration ({effectiveDuration}s).
          </div>
        )}
      </div>

      {/* Transport & Source Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            className="ivlabs-btn-secondary"
            title="Step back 1s"
          >
            -1s
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="ivlabs-btn-secondary font-medium"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => stepBy(1)}
            className="ivlabs-btn-secondary"
            title="Step forward 1s"
          >
            +1s
          </button>

          <select
            aria-label="Playback speed"
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="bg-[#102227] border border-[#2b545e] rounded px-1.5 py-1 text-slate-200 focus:border-teal-400 focus:outline-none"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>
      </div>

      {/* Scrub Bar */}
      <div className="flex items-center gap-2 text-xs">
        <input
          type="range"
          min={0}
          max={effectiveDuration}
          step={0.1}
          value={clampedPlayhead}
          onChange={(e) => {
            const next = Number(e.target.value);
            onSeek(next);
            if (videoRef.current) {
              videoRef.current.currentTime = next;
            }
          }}
          aria-label="Scrub video timeline"
          className="w-full accent-teal-400 cursor-pointer"
        />
        <span className="font-mono text-slate-400 whitespace-nowrap">
          {formatTime(clampedPlayhead)}
        </span>
      </div>

      {/* Custom Video URL */}
      {onUpdateSegmentVideoUrl && (
        <form
          className="flex gap-1.5 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            const url = customUrlDraft.trim();
            if (url) onUpdateSegmentVideoUrl(segment.id, url);
          }}
        >
          <input
            type="text"
            aria-label="Video URL"
            placeholder="Enter video URL..."
            value={customUrlDraft}
            onChange={(e) => setCustomUrlDraft(e.target.value)}
            className="min-w-0 flex-1 bg-[#040b0e] border border-[#2b545e] focus:border-teal-400 focus:outline-none rounded px-2 py-1.5 text-slate-100"
          />
          <button
            type="submit"
            disabled={!customUrlDraft.trim()}
            className="ivlabs-btn-secondary disabled:opacity-50"
          >
            Load URL
          </button>
        </form>
      )}
    </section>
  );
};