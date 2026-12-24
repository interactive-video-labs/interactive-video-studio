import type { IVLabsCuePoint, IVLabsSegment } from '../../schema/ivlabsSchema';

export function formatSec(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  return `${safe.toFixed(1)}s`;
}

export function interactionBadgeClasses(
  type: IVLabsCuePoint['interactionType'],
  isSelected: boolean
): string {
  if (isSelected) {
    return 'bg-indigo-600 text-white border-indigo-400 font-semibold shadow';
  }
  switch (type) {
    case 'choice-video-segment-change':
      return 'bg-teal-950 text-teal-200 border-teal-500 hover:bg-teal-900';
    case 'choice':
      return 'bg-cyan-950 text-cyan-200 border-cyan-600 hover:bg-cyan-900';
    case 'text':
      return 'bg-emerald-950 text-emerald-200 border-emerald-500 hover:bg-emerald-900';
  }
}

export function resolveSegmentDuration(
  segment: IVLabsSegment | null,
  cues: IVLabsCuePoint[],
  fallbackDuration: number
): number {
  if (typeof segment?.duration === 'number' && segment.duration > 0) {
    return segment.duration;
  }
  const maxCueTime = cues.reduce((max, c) => Math.max(max, c.time), 0);
  return Math.max(fallbackDuration, maxCueTime + 2);
}

export function buildRulerTicks(duration: number): number[] {
  const step = duration <= 15 ? 1 : duration <= 60 ? 5 : 10;
  const ticks: number[] = [];
  for (let t = 0; t <= duration; t += step) {
    ticks.push(Number(t.toFixed(1)));
  }
  return ticks;
}