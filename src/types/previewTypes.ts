import type {
  IVLabsCuePoint,
  IVLabsEventName,
  IVLabsProjectBundle,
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

export const CUE_TRIGGER_TOLERANCE_SEC = 0.35;