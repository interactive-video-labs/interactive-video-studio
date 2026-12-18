/**
 * Schema & state definitions for interactive-video-studio.
 * Designed to stay wire-compatible with IVLabsPlayer bundles in @interactive-video-labs/core
 * while keeping canvas/editor metadata out of exported JSON.
 */

export type IVLabsPlayerState = 'idle' | 'playing' | 'waitingForInteraction';

export type IVLabsInteractionType =
  | 'choice-video-segment-change'
  | 'choice'
  | 'text';

export type IVLabsEventName =
  | 'PLAYER_LOADED'
  | 'VIDEO_STARTED'
  | 'VIDEO_PAUSED'
  | 'VIDEO_ENDED'
  | 'CUE_TRIGGERED'
  | 'INTERACTION_COMPLETED'
  | 'ERROR';

export interface IVLabsChoiceOption {
  id: string;
  label: string;
  /** Target segment ID when interactionType is 'choice-video-segment-change' */
  targetSegmentId?: string;
  value?: string;
}

export interface IVLabsCuePoint {
  id: string;
  /** Timestamp in seconds (preserved when not tied to a subtitle) */
  time: number;
  /** Optional subtitle text match for subtitle-based cue evaluation */
  subtitleMatch?: string;
  segmentId: string;
  interactionType: IVLabsInteractionType;
  prompt: string;
  options?: IVLabsChoiceOption[];
  placeholder?: string;
  /** Optional localization key for prompt/options */
  i18nKey?: string;
  /** Custom metadata forwarded with CUE_TRIGGERED / INTERACTION_COMPLETED */
  payload?: Record<string, unknown>;
}

export interface IVLabsSegment {
  id: string;
  title: string;
  videoUrl: string;
  duration?: number;
  isEntry?: boolean;
  nextSegmentId?: string;
}

export type TranslationDictionary = Record<string, Record<string, string>>;

/**
 * Portable project bundle exchanged with IVLabsPlayer, JSON files,
 * or backend persistence APIs (e.g. FastAPI / SQLAlchemy services).
 */
export interface IVLabsProjectBundle {
  version: string;
  entrySegmentId: string;
  segments: IVLabsSegment[];
  cues: IVLabsCuePoint[];
  translations?: TranslationDictionary;
}

export interface GraphNodePosition {
  x: number;
  y: number;
}

/**
 * Editor-only state wrapper. Strip nodePositions, selection, and playheadTime
 * before persisting a bundle to disk or a backend endpoint.
 */
export interface EditorProjectState extends IVLabsProjectBundle {
  selectedSegmentId: string | null;
  selectedCueId: string | null;
  nodePositions: Record<string, GraphNodePosition>;
  playheadTime: number;
}

export function extractBundle(state: EditorProjectState): IVLabsProjectBundle {
  return {
    version: state.version || '0.1.0',
    entrySegmentId: state.entrySegmentId,
    segments: state.segments.map((seg) => ({
      ...seg,
      isEntry: seg.id === state.entrySegmentId || Boolean(seg.isEntry),
    })),
    cues: state.cues.map((cue) => ({
      ...cue,
      options: cue.options ? cue.options.map((opt) => ({ ...opt })) : undefined,
      payload: cue.payload ? { ...cue.payload } : undefined,
    })),
    ...(state.translations ? { translations: state.translations } : {}),
  };
}

export function createEditorStateFromBundle(
  bundle: IVLabsProjectBundle,
  previousPositions: Record<string, GraphNodePosition> = {}
): EditorProjectState {
  const entrySegmentId = bundle.entrySegmentId || bundle.segments[0]?.id || '';
  const nodePositions: Record<string, GraphNodePosition> = {};

  bundle.segments.forEach((seg, index) => {
    nodePositions[seg.id] = previousPositions[seg.id] ?? {
      x: 60 + (index % 3) * 230,
      y: 60 + Math.floor(index / 3) * 140,
    };
  });

  return {
    version: bundle.version || '0.1.0',
    entrySegmentId,
    segments: bundle.segments,
    cues: bundle.cues,
    translations: bundle.translations,
    selectedSegmentId: entrySegmentId || null,
    selectedCueId: bundle.cues[0]?.id ?? null,
    nodePositions,
    playheadTime: 0,
  };
}