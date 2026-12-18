import type { IVLabsProjectBundle } from './ivlabsSchema';

export type ValidationSeverity = 'error' | 'warning';

export type ValidationCode =
  | 'MISSING_ENTRY'
  | 'DUPLICATE_SEGMENT_ID'
  | 'BROKEN_TARGET'
  | 'UNREACHABLE_SEGMENT'
  | 'DEAD_END_SEGMENT'
  | 'OUT_OF_RANGE_CUE'
  | 'DUPLICATE_CUE_TIME'
  | 'EMPTY_PROMPT'
  | 'MISSING_BRANCH_TARGETS';

export interface ValidationIssue {
  severity: ValidationSeverity;
  code: ValidationCode;
  message: string;
  segmentId?: string;
  cueId?: string;
}

export function validateProject(bundle: IVLabsProjectBundle): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (bundle.segments.length === 0) {
    issues.push({
      severity: 'error',
      code: 'MISSING_ENTRY',
      message: 'Project has no segments.',
    });
    return issues;
  }

  // Detect duplicate segment IDs
  const seenSegmentIds = new Set<string>();
  for (const seg of bundle.segments) {
    if (seenSegmentIds.has(seg.id)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_SEGMENT_ID',
        segmentId: seg.id,
        message: `Duplicate segment ID "${seg.id}".`,
      });
    }
    seenSegmentIds.add(seg.id);
  }

  const segmentMap = new Map(bundle.segments.map((s) => [s.id, s]));

  if (!bundle.entrySegmentId || !segmentMap.has(bundle.entrySegmentId)) {
    issues.push({
      severity: 'error',
      code: 'MISSING_ENTRY',
      message: `Entry segment "${bundle.entrySegmentId}" does not exist.`,
    });
    return issues;
  }

  // Build directed graph for reachability and dead-end analysis
  const outgoing = new Map<string, Set<string>>();
  for (const seg of bundle.segments) {
    outgoing.set(seg.id, new Set());
    if (seg.nextSegmentId) {
      if (!segmentMap.has(seg.nextSegmentId)) {
        issues.push({
          severity: 'error',
          code: 'BROKEN_TARGET',
          segmentId: seg.id,
          message: `Segment "${seg.title}" points to missing nextSegmentId "${seg.nextSegmentId}".`,
        });
      } else {
        outgoing.get(seg.id)!.add(seg.nextSegmentId);
      }
    }
  }

  // Validate cues & collect branch edges
  const cuesBySegmentAndTime = new Map<string, string[]>();

  for (const cue of bundle.cues) {
    if (!cue.prompt.trim()) {
      issues.push({
        severity: 'warning',
        code: 'EMPTY_PROMPT',
        segmentId: cue.segmentId,
        cueId: cue.id,
        message: `Cue "${cue.id}" has an empty prompt.`,
      });
    }

    const seg = segmentMap.get(cue.segmentId);
    if (!seg) {
      issues.push({
        severity: 'error',
        code: 'BROKEN_TARGET',
        cueId: cue.id,
        message: `Cue "${cue.id}" references missing segment "${cue.segmentId}".`,
      });
      continue;
    }

    const bucketKey = `${cue.segmentId}:${cue.time}`;
    const existingCues = cuesBySegmentAndTime.get(bucketKey) ?? [];
    existingCues.push(cue.id);
    cuesBySegmentAndTime.set(bucketKey, existingCues);

    if (typeof seg.duration === 'number' && seg.duration > 0 && cue.time > seg.duration) {
      issues.push({
        severity: 'warning',
        code: 'OUT_OF_RANGE_CUE',
        segmentId: seg.id,
        cueId: cue.id,
        message: `Cue "${cue.id}" at ${cue.time}s exceeds "${seg.title}" duration (${seg.duration}s).`,
      });
    }

    if (cue.interactionType === 'choice-video-segment-change') {
      const options = cue.options ?? [];
      let hasAnyTarget = false;

      for (const opt of options) {
        if (opt.targetSegmentId) {
          hasAnyTarget = true;
          if (!segmentMap.has(opt.targetSegmentId)) {
            issues.push({
              severity: 'error',
              code: 'BROKEN_TARGET',
              segmentId: seg.id,
              cueId: cue.id,
              message: `Choice "${opt.label}" on cue "${cue.id}" targets missing segment "${opt.targetSegmentId}".`,
            });
          } else {
            outgoing.get(seg.id)!.add(opt.targetSegmentId);
          }
        }
      }

      if (!hasAnyTarget) {
        issues.push({
          severity: 'warning',
          code: 'MISSING_BRANCH_TARGETS',
          segmentId: seg.id,
          cueId: cue.id,
          message: `Cue "${cue.id}" uses choice-video-segment-change but has no target segments assigned.`,
        });
      }
    }
  }

  for (const [bucketKey, cueIds] of cuesBySegmentAndTime.entries()) {
    if (cueIds.length > 1) {
      const [segmentId, timeStr] = bucketKey.split(':');
      issues.push({
        severity: 'warning',
        code: 'DUPLICATE_CUE_TIME',
        segmentId,
        message: `Multiple cues (${cueIds.join(', ')}) share ${timeStr}s in segment "${segmentId}".`,
      });
    }
  }

  // BFS reachability from entrySegmentId
  const visited = new Set<string>([bundle.entrySegmentId]);
  const queue = [bundle.entrySegmentId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const next of outgoing.get(current) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  for (const seg of bundle.segments) {
    if (!visited.has(seg.id)) {
      issues.push({
        severity: 'warning',
        code: 'UNREACHABLE_SEGMENT',
        segmentId: seg.id,
        message: `Segment "${seg.title}" is unreachable from "${bundle.entrySegmentId}".`,
      });
    }

    if ((outgoing.get(seg.id)?.size ?? 0) === 0 && bundle.segments.length > 1) {
      issues.push({
        severity: 'warning',
        code: 'DEAD_END_SEGMENT',
        segmentId: seg.id,
        message: `Segment "${seg.title}" has no outgoing branch or nextSegmentId.`,
      });
    }
  }

  return issues;
}

export function hasValidationErrors(issues: ValidationIssue[]): boolean {
  return issues.some((issue) => issue.severity === 'error');
}