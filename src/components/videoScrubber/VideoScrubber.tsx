import React from 'react';
import { formatTime } from './scrubberFormat';
import type { VideoScrubberProps } from '../../types/scrubberTypes';
import { useVideoScrubberState } from './useVideoScrubberState';
import { VideoTransportBar } from './VideoTransportBar';
import { VideoUrlForm } from './VideoUrlForm';

export const VideoScrubber: React.FC<VideoScrubberProps> = ({
  segment,
  playheadTime,
  onSeek,
  onPlayheadChange,
  onAddCueAtPlayhead,
  onUpdateSegmentVideoUrl,
  onDetectedDuration,
}) => {
  const {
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
  } = useVideoScrubberState({
    segment,
    playheadTime,
    onSeek,
    onDetectedDuration,
  });

  if (!segment) {
    return (
      <section className="ivlabs-panel p-4 text-xs text-slate-400">
        Select or create a segment to scrub video and place cues.
      </section>
    );
  }

  return (
    <section className="ivlabs-panel p-3 space-y-2.5">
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

      <div className="relative ivlabs-canvas overflow-hidden">
        <video
          ref={videoRef}
          controls
          className="w-full max-h-64 object-contain"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => setLoadError(true)}
          onTimeUpdate={(e) => onPlayheadChange(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => handleLoadedMetadata(e.currentTarget.duration)}
        />
        {loadError && (
          <div className="px-3 py-2 text-[11px] text-rose-300 bg-rose-950/60 border-t border-rose-800/60">
            Unable to load video metadata. Using fallback duration (
            {effectiveDuration}s).
          </div>
        )}
      </div>

      <VideoTransportBar
        isPlaying={isPlaying}
        playbackRate={playbackRate}
        onStepBack={() => stepBy(-1)}
        onTogglePlay={togglePlay}
        onStepForward={() => stepBy(1)}
        onPlaybackRateChange={setPlaybackRate}
      />

      <div className="flex items-center gap-2 text-xs">
        <input
          type="range"
          min={0}
          max={effectiveDuration}
          step={0.1}
          value={clampedPlayhead}
          onChange={(e) => scrubTo(Number(e.target.value))}
          aria-label="Scrub video timeline"
          className="w-full accent-teal-400 cursor-pointer"
        />
        <span className="font-mono text-slate-400 whitespace-nowrap">
          {formatTime(clampedPlayhead)}
        </span>
      </div>

      {onUpdateSegmentVideoUrl && (
        <VideoUrlForm
          value={customUrlDraft}
          onChange={setCustomUrlDraft}
          onSubmitUrl={(url) => onUpdateSegmentVideoUrl(segment.id, url)}
        />
      )}
    </section>
  );
};