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

export const LEFT_GUTTER_PX = 128;