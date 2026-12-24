import type {
  IVLabsCuePoint,
  IVLabsSegment,
} from '../schema/ivlabsSchema';
import type { ValidationIssue } from '../schema/validators';

export interface CueInspectorProps {
  cue: IVLabsCuePoint | null;
  segments: IVLabsSegment[];
  issues?: ValidationIssue[];
  onUpdateCue: (cueId: string, patch: Partial<IVLabsCuePoint>) => void;
  onDeleteCue: (cueId: string) => void;
  onSeekToCue?: (seconds: number) => void;
}