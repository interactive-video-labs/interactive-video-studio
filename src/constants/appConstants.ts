import type {
  GraphNodePosition,
  IVLabsProjectBundle,
} from '../schema/ivlabsSchema';
import type { SavedBackendConfig, SampleVideoPreset } from '../types/appTypes';

export const SAMPLE_VIDEOS: SampleVideoPreset[] = [
  {
    label: 'Sample 1 (Flower)',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  },
  {
    label: 'Sample 2 (Big Buck Bunny)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  },
];

export const INITIAL_BUNDLE: IVLabsProjectBundle = {
  version: '0.1.0',
  entrySegmentId: 'seg-intro',
  segments: [
    {
      id: 'seg-intro',
      title: 'Intro Briefing',
      videoUrl: SAMPLE_VIDEOS[0].url,
      duration: 15,
      isEntry: true,
    },
    {
      id: 'seg-path-a',
      title: 'Guided Walkthrough',
      videoUrl: SAMPLE_VIDEOS[1].url,
      duration: 20,
    },
    {
      id: 'seg-path-b',
      title: 'Deep Dive Lab',
      videoUrl: SAMPLE_VIDEOS[0].url,
      duration: 15,
    },
  ],
  cues: [
    {
      id: 'cue-1',
      time: 4,
      subtitleMatch: 'choose your track',
      segmentId: 'seg-intro',
      interactionType: 'choice-video-segment-change',
      prompt: 'Which path would you like to take?',
      options: [
        { id: 'opt-a', label: 'Guided Walkthrough', targetSegmentId: 'seg-path-a' },
        { id: 'opt-b', label: 'Deep Dive Lab', targetSegmentId: 'seg-path-b' },
      ],
    },
    {
      id: 'cue-2',
      time: 6,
      segmentId: 'seg-path-a',
      interactionType: 'text',
      prompt: 'Summarize one takeaway from this segment:',
      placeholder: 'Type your note...',
    },
  ],
};

export const INITIAL_POSITIONS: Record<string, GraphNodePosition> = {
  'seg-intro': { x: 48, y: 112 },
  'seg-path-a': { x: 280, y: 44 },
  'seg-path-b': { x: 280, y: 184 },
};

export const STORAGE_KEY_BACKEND = 'ivlabs-studio.backend-config';

export const DEFAULT_BACKEND_CONFIG: SavedBackendConfig = {
  baseUrl: 'http://localhost:8000',
  authToken: '',
  projectId: 'demo-project',
  sessionId: 'preview-session',
};
