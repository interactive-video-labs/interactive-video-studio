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

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function toSegmentId(label: string, usedIds: Set<string>): string {
  const baseId = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'segment';
  let segmentId = baseId;
  let suffix = 2;
  while (usedIds.has(segmentId)) {
    segmentId = `${baseId}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(segmentId);
  return segmentId;
}

export function parseRemoteConfigJson(raw: string): IVLabsProjectBundle {
  const parsed: unknown = JSON.parse(raw);
  const config = asRecord(parsed);

  if (!config) {
    throw new Error('Remote config must be a JSON object.');
  }

  if (Array.isArray(config.segments) && Array.isArray(config.cues)) {
    return parseBundleJson(raw);
  }

  if (typeof config.videoUrl !== 'string' || !config.videoUrl.trim()) {
    throw new Error('Remote config must include a "videoUrl" string.');
  }
  if (!Array.isArray(config.cues)) {
    throw new Error('Remote config must include a "cues" array.');
  }

  const mainSegmentId = 'main';
  const segments: IVLabsProjectBundle['segments'] = [{
    id: mainSegmentId,
    title: 'Main Video',
    videoUrl: config.videoUrl,
    isEntry: true,
  }];
  const usedSegmentIds = new Set([mainSegmentId]);
  const segmentIdByVideoUrl = new Map([[config.videoUrl, mainSegmentId]]);

  for (const rawCue of config.cues) {
    const cue = asRecord(rawCue);
    const payload = asRecord(cue?.payload);
    const interaction = asRecord(payload?.interaction);
    if (interaction?.type !== 'choice-video-segment-change' || !Array.isArray(interaction.options)) {
      continue;
    }

    for (const rawOption of interaction.options) {
      const option = asRecord(rawOption);
      if (typeof option?.video !== 'string' || !option.video.trim()) continue;
      if (segmentIdByVideoUrl.has(option.video)) continue;

      const label = typeof option.level === 'string'
        ? option.level
        : `Segment ${segments.length}`;
      const id = toSegmentId(label, usedSegmentIds);
      segmentIdByVideoUrl.set(option.video, id);
      segments.push({ id, title: label, videoUrl: option.video });
    }
  }

  const cues: IVLabsProjectBundle['cues'] = config.cues.map((rawCue, index) => {
    const sourceCue = asRecord(rawCue);
    if (!sourceCue) {
      throw new Error(`Remote config cue at index ${index} must be an object.`);
    }

    const payload = asRecord(sourceCue.payload) ?? {};
    const interaction = asRecord(payload.interaction);
    const interactionType = interaction?.type === 'choice-video-segment-change'
      ? 'choice-video-segment-change'
      : interaction?.type === 'choice'
        ? 'choice'
        : 'text';
    const rawOptions = Array.isArray(interaction?.options) ? interaction.options : [];
    const options = rawOptions.flatMap((rawOption, optionIndex) => {
      const option = asRecord(rawOption);
      const label = typeof rawOption === 'string'
        ? rawOption
        : typeof option?.label === 'string'
          ? option.label
          : typeof option?.level === 'string'
            ? option.level
            : null;
      if (!label) return [];

      const videoUrl = typeof option?.video === 'string' ? option.video : undefined;
      const targetSegmentId = videoUrl
        ? segmentIdByVideoUrl.get(videoUrl)
        : undefined;
      return [{
        id: typeof option?.id === 'string' ? option.id : `opt-${index + 1}-${optionIndex + 1}`,
        label,
        ...(targetSegmentId ? { targetSegmentId } : {}),
      }];
    });

    const question = typeof interaction?.question === 'string'
      ? interaction.question
      : undefined;
    const message = typeof payload.message === 'string' ? payload.message : undefined;
    const label = typeof sourceCue.label === 'string' ? sourceCue.label : undefined;
    const prompt = question ?? message ?? label ?? 'Interactive cue';
    const time = typeof sourceCue.time === 'number' && Number.isFinite(sourceCue.time)
      ? Math.max(0, sourceCue.time)
      : 0;

    return {
      id: typeof sourceCue.id === 'string' && sourceCue.id
        ? sourceCue.id
        : `cue-${index + 1}`,
      time,
      ...(sourceCue.source === 'subtitle' && typeof sourceCue.subtitleText === 'string'
        ? { subtitleMatch: sourceCue.subtitleText }
        : {}),
      segmentId: mainSegmentId,
      interactionType,
      prompt,
      ...(options.length > 0 ? { options } : {}),
      payload,
    };
  });

  const duration = cues.reduce((maxTime, cue) => Math.max(maxTime, cue.time), 0);
  const translations = asRecord(config.translations);

  return {
    version: '0.1.0',
    entrySegmentId: mainSegmentId,
    segments: segments.map((segment) => (
      segment.id === mainSegmentId ? { ...segment, duration } : segment
    )),
    cues,
    ...(translations
      ? { translations: translations as IVLabsProjectBundle['translations'] }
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
  const bundle = parseRemoteConfigJson(text);
  cachedRemoteBundle = structuredClone(bundle);
  return bundle;
}