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