import type {
  GraphNodePosition,
  IVLabsCuePoint,
  IVLabsSegment,
} from '../../schema/ivlabsSchema';
import type { ValidationIssue } from '../../schema/validators';
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  type GraphEdge,
  type SegmentIssueCounts,
} from '../../types/graphTypes';

export function buildGraphEdges(
  segments: IVLabsSegment[],
  cues: IVLabsCuePoint[],
  segmentIdSet: Set<string>
): GraphEdge[] {
  const result: GraphEdge[] = [];

  for (const seg of segments) {
    if (seg.nextSegmentId) {
      result.push({
        id: `next-${seg.id}-${seg.nextSegmentId}`,
        from: seg.id,
        to: seg.nextSegmentId,
        label: 'next',
        kind: 'next',
        broken: !segmentIdSet.has(seg.nextSegmentId),
      });
    }
  }

  for (const cue of cues) {
    if (cue.interactionType !== 'choice-video-segment-change') continue;
    for (const opt of cue.options ?? []) {
      if (!opt.targetSegmentId) continue;
      result.push({
        id: `cue-${cue.id}-${opt.id}-${opt.targetSegmentId}`,
        from: cue.segmentId,
        to: opt.targetSegmentId,
        label: opt.label || 'branch',
        kind: 'branch',
        broken: !segmentIdSet.has(opt.targetSegmentId),
      });
    }
  }

  return result;
}

export function countCuesBySegment(cues: IVLabsCuePoint[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const cue of cues) {
    map.set(cue.segmentId, (map.get(cue.segmentId) ?? 0) + 1);
  }
  return map;
}

export function groupIssuesBySegment(
  issues: ValidationIssue[]
): Map<string, SegmentIssueCounts> {
  const map = new Map<string, SegmentIssueCounts>();
  for (const issue of issues) {
    if (!issue.segmentId) continue;
    const current = map.get(issue.segmentId) ?? { errors: 0, warnings: 0 };
    if (issue.severity === 'error') current.errors += 1;
    else current.warnings += 1;
    map.set(issue.segmentId, current);
  }
  return map;
}

export function getCanvasBounds(
  segments: IVLabsSegment[],
  nodePositions: Record<string, GraphNodePosition>
): { width: number; height: number } {
  const width = segments.reduce((acc, seg, idx) => {
    const pos = nodePositions[seg.id] ?? { x: 40 + idx * 210, y: 40 };
    return Math.max(acc, pos.x + NODE_WIDTH + 48);
  }, 520);

  const height = segments.reduce((acc, seg, idx) => {
    const pos = nodePositions[seg.id] ?? { x: 40, y: 40 + idx * 110 };
    return Math.max(acc, pos.y + NODE_HEIGHT + 48);
  }, 280);

  return { width, height };
}