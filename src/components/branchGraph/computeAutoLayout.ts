import type {
  GraphNodePosition,
  IVLabsCuePoint,
  IVLabsSegment,
} from '../../schema/ivlabsSchema';

export function computeAutoLayout(
  segments: IVLabsSegment[],
  cues: IVLabsCuePoint[],
  entrySegmentId: string
): Record<string, GraphNodePosition> {
  const segmentIds = new Set(segments.map((s) => s.id));
  const adjacency = new Map<string, string[]>();

  for (const seg of segments) {
    adjacency.set(seg.id, []);
    if (seg.nextSegmentId && segmentIds.has(seg.nextSegmentId)) {
      adjacency.get(seg.id)!.push(seg.nextSegmentId);
    }
  }

  for (const cue of cues) {
    if (cue.interactionType !== 'choice-video-segment-change') continue;
    for (const opt of cue.options ?? []) {
      if (opt.targetSegmentId && segmentIds.has(opt.targetSegmentId)) {
        const list = adjacency.get(cue.segmentId) ?? [];
        if (!list.includes(opt.targetSegmentId)) {
          list.push(opt.targetSegmentId);
          adjacency.set(cue.segmentId, list);
        }
      }
    }
  }

  const depth = new Map<string, number>();
  const root = segmentIds.has(entrySegmentId) ? entrySegmentId : segments[0]?.id;
  if (root) {
    const queue: string[] = [root];
    depth.set(root, 0);
    while (queue.length > 0) {
      const current = queue.shift()!;
      const currentDepth = depth.get(current) ?? 0;
      for (const next of adjacency.get(current) ?? []) {
        if (!depth.has(next)) {
          depth.set(next, currentDepth + 1);
          queue.push(next);
        }
      }
    }
  }

  const maxDepth = Math.max(0, ...Array.from(depth.values()));
  const columns = new Map<number, IVLabsSegment[]>();

  segments.forEach((seg, idx) => {
    const col = depth.get(seg.id) ?? maxDepth + 1 + (idx % 2);
    const bucket = columns.get(col) ?? [];
    bucket.push(seg);
    columns.set(col, bucket);
  });

  const positions: Record<string, GraphNodePosition> = {};
  for (const [col, bucket] of columns.entries()) {
    bucket.forEach((seg, row) => {
      positions[seg.id] = {
        x: 36 + col * 220,
        y: 32 + row * 112,
      };
    });
  }
  return positions;
}