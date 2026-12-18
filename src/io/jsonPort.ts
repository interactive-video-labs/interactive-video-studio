import {
  createEditorStateFromBundle,
  extractBundle,
  type EditorProjectState,
  type GraphNodePosition,
  type IVLabsProjectBundle,
} from '../schema/ivlabsSchema';

export const DEFAULT_REMOTE_CONFIG_URL =
  'https://interactive-video-labs.github.io/data/ivlabs-player-config.json';

let cachedRemoteBundle: IVLabsProjectBundle | null = null;

export function serializeBundle(state: EditorProjectState, pretty = true): string {
  const bundle = extractBundle(state);
  return JSON.stringify(bundle, null, pretty ? 2 : 0);
}

export function parseBundleJson(raw: string): IVLabsProjectBundle {
  const parsed: unknown = JSON.parse(raw);

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Bundle JSON must be an object.');
  }

  const candidate = parsed as Partial<IVLabsProjectBundle>;

  if (!Array.isArray(candidate.segments)) {
    throw new Error('Bundle JSON must include a "segments" array.');
  }

  if (!Array.isArray(candidate.cues)) {
    throw new Error('Bundle JSON must include a "cues" array.');
  }

  const entrySegmentId =
    typeof candidate.entrySegmentId === 'string' && candidate.entrySegmentId.trim()
      ? candidate.entrySegmentId
      : candidate.segments[0]?.id ?? '';

  return {
    version: typeof candidate.version === 'string' && candidate.version ? candidate.version : '0.1.0',
    entrySegmentId,
    segments: candidate.segments,
    cues: candidate.cues,
    ...(candidate.translations && typeof candidate.translations === 'object'
      ? { translations: candidate.translations }
      : {}),
  };
}

export function importEditorStateFromJson(
  raw: string,
  previousPositions: Record<string, GraphNodePosition> = {}
): EditorProjectState {
  const bundle = parseBundleJson(raw);
  return createEditorStateFromBundle(bundle, previousPositions);
}

export function downloadBundleJson(
  state: EditorProjectState,
  filename = 'ivlabs-project.json'
): void {
  const json = serializeBundle(state, true);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

export async function fetchRemoteBundle(
  url: string = DEFAULT_REMOTE_CONFIG_URL,
  options?: { forceRefresh?: boolean }
): Promise<IVLabsProjectBundle> {
  if (!options?.forceRefresh && cachedRemoteBundle) {
    return structuredClone(cachedRemoteBundle);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch project bundle (${response.status}): ${url}`);
  }

  const text = await response.text();
  const bundle = parseBundleJson(text);
  cachedRemoteBundle = structuredClone(bundle);
  return bundle;
}