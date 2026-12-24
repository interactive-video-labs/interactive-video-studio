import React from 'react';
import { Button, SelectInput } from '../ui';

interface VideoTransportBarProps {
  isPlaying: boolean;
  playbackRate: number;
  onStepBack: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onPlaybackRateChange: (rate: number) => void;
}

export const VideoTransportBar: React.FC<VideoTransportBarProps> = ({
  isPlaying,
  playbackRate,
  onStepBack,
  onTogglePlay,
  onStepForward,
  onPlaybackRateChange,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
    <div className="flex items-center gap-1.5">
      <Button
        size="sm"
        onClick={onStepBack}
        className="ivlabs-btn-secondary"
        title="Step back 1s"
      >
        -1s
      </Button>
      <Button
        size="sm"
        onClick={onTogglePlay}
        className="ivlabs-btn-secondary font-medium"
      >
        {isPlaying ? 'Pause' : 'Play'}
      </Button>
      <Button
        size="sm"
        onClick={onStepForward}
        className="ivlabs-btn-secondary"
        title="Step forward 1s"
      >
        +1s
      </Button>

      <SelectInput
        aria-label="Playback speed"
        value={playbackRate}
        onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
        className="w-auto bg-[#102227] border-[#2b545e] px-1.5 py-1 text-slate-200 focus:border-teal-400"
      >
        <option value={0.5}>0.5x</option>
        <option value={1}>1x</option>
        <option value={1.25}>1.25x</option>
        <option value={1.5}>1.5x</option>
        <option value={2}>2x</option>
      </SelectInput>
    </div>
  </div>
);