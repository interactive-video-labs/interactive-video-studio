import type {
  GraphNodePosition,
  IVLabsCuePoint,
  IVLabsSegment,
} from '../schema/ivlabsSchema';
import type { ValidationIssue } from '../schema/validators';

export interface BranchGraphProps {
  segments: IVLabsSegment[];
  cues: IVLabsCuePoint[];
  entrySegmentId: string;
  selectedSegmentId: string | null;
  nodePositions: Record<string, GraphNodePosition>;
  issues?: ValidationIssue[];
  onSelectSegment: (segmentId: string) => void;
  onMoveNode: (segmentId: string, position: GraphNodePosition) => void;
  onAutoLayout?: (positions: Record<string, GraphNodePosition>) => void;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  kind: 'branch' | 'next';
  broken: boolean;
}

export interface SegmentIssueCounts {
  errors: number;
  warnings: number;
}

export const NODE_WIDTH = 160;
export const NODE_HEIGHT = 64;