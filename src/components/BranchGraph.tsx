import React, { useEffect, useMemo, useRef, useState } from 'react';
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

interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  kind: 'branch' | 'next';
  broken: boolean;
}

const NODE_WIDTH = 160;
const NODE_HEIGHT = 64;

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

export const BranchGraph: React.FC<BranchGraphProps> = ({
  segments,
  cues,
  entrySegmentId,
  selectedSegmentId,
  nodePositions,
  issues = [],
  onSelectSegment,
  onMoveNode,
  onAutoLayout,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const segmentIdSet = useMemo(
    () => new Set(segments.map((s) => s.id)),
    [segments]
  );

  useEffect(() => {
    if (!draggingId) return;

    const handleMove = (e: MouseEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = Math.max(
        16,
        Math.min(Math.max(240, rect.width - NODE_WIDTH - 16), e.clientX - rect.left - NODE_WIDTH / 2)
      );
      const y = Math.max(
        16,
        Math.min(Math.max(120, rect.height - NODE_HEIGHT - 16), e.clientY - rect.top - NODE_HEIGHT / 2)
      );
      onMoveNode(draggingId, { x, y });
    };

    const handleUp = () => setDraggingId(null);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [draggingId, onMoveNode]);

  const edges = useMemo<GraphEdge[]>(() => {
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
  }, [segments, cues, segmentIdSet]);

  const cueCountsBySegment = useMemo(() => {
    const map = new Map<string, number>();
    for (const cue of cues) {
      map.set(cue.segmentId, (map.get(cue.segmentId) ?? 0) + 1);
    }
    return map;
  }, [cues]);

  const issuesBySegment = useMemo(() => {
    const map = new Map<string, { errors: number; warnings: number }>();
    for (const issue of issues) {
      if (!issue.segmentId) continue;
      const current = map.get(issue.segmentId) ?? { errors: 0, warnings: 0 };
      if (issue.severity === 'error') current.errors += 1;
      else current.warnings += 1;
      map.set(issue.segmentId, current);
    }
    return map;
  }, [issues]);

  const canvasMinWidth = useMemo(() => {
    const maxX = segments.reduce((acc, seg, idx) => {
      const pos = nodePositions[seg.id] ?? { x: 40 + idx * 210, y: 40 };
      return Math.max(acc, pos.x + NODE_WIDTH + 48);
    }, 520);
    return maxX;
  }, [segments, nodePositions]);

  const canvasMinHeight = useMemo(() => {
    const maxY = segments.reduce((acc, seg, idx) => {
      const pos = nodePositions[seg.id] ?? { x: 40, y: 40 + idx * 110 };
      return Math.max(acc, pos.y + NODE_HEIGHT + 48);
    }, 280);
    return maxY;
  }, [segments, nodePositions]);

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex-1 min-h-[280px] flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-slate-200">Branching Graph</h3>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <span className="w-3 h-0.5 bg-indigo-400 inline-block" />
            choice branch
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <span className="w-3 h-0.5 bg-emerald-400 border-dashed inline-block" />
            next segment
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400 hidden sm:inline">Drag nodes to arrange</span>
          {onAutoLayout && (
            <button
              type="button"
              onClick={() =>
                onAutoLayout(computeAutoLayout(segments, cues, entrySegmentId))
              }
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              Auto Layout
            </button>
          )}
        </div>
      </div>

      <div className="relative flex-1 bg-slate-950 border border-slate-800 rounded overflow-auto min-h-[240px]">
        <div
          style={{ width: canvasMinWidth, height: canvasMinHeight }}
          className="relative"
        >
          <svg
            ref={svgRef}
            width={canvasMinWidth}
            height={canvasMinHeight}
            className="block"
          >
            <defs>
              <marker
                id="branch-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8" />
              </marker>
              <marker
                id="next-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
              </marker>
              <marker
                id="broken-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f87171" />
              </marker>
            </defs>

            {edges.map((edge) => {
              const fromPos = nodePositions[edge.from];
              const toPos = nodePositions[edge.to];
              if (!fromPos || !toPos) return null;

              const x1 = fromPos.x + NODE_WIDTH;
              const y1 = fromPos.y + NODE_HEIGHT / 2;
              const x2 = toPos.x;
              const y2 = toPos.y + NODE_HEIGHT / 2;
              const delta = Math.max(48, Math.abs(x2 - x1) * 0.5);
              const cx1 = x1 + delta;
              const cx2 = x2 - delta;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;

              const stroke = edge.broken
                ? '#f87171'
                : edge.kind === 'branch'
                  ? '#818cf8'
                  : '#34d399';
              const markerEnd = edge.broken
                ? 'url(#broken-arrow)'
                : edge.kind === 'branch'
                  ? 'url(#branch-arrow)'
                  : 'url(#next-arrow)';

              return (
                <g key={edge.id}>
                  <path
                    d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={2}
                    strokeDasharray={edge.kind === 'next' ? '5 4' : undefined}
                    markerEnd={markerEnd}
                  />
                  <rect
                    x={midX - 36}
                    y={midY - 16}
                    width={72}
                    height={14}
                    rx={3}
                    fill="#020617"
                    opacity={0.85}
                  />
                  <text
                    x={midX}
                    y={midY - 6}
                    textAnchor="middle"
                    className="fill-slate-300 text-[10px]"
                  >
                    {edge.label.length > 12 ? `${edge.label.slice(0, 11)}…` : edge.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {segments.map((seg, idx) => {
            const pos = nodePositions[seg.id] ?? {
              x: 40 + (idx % 3) * 210,
              y: 40 + Math.floor(idx / 3) * 120,
            };
            const isSelected = seg.id === selectedSegmentId;
            const isEntry = seg.id === entrySegmentId;
            const cueCount = cueCountsBySegment.get(seg.id) ?? 0;
            const segIssues = issuesBySegment.get(seg.id);

            const ringClass = segIssues?.errors
              ? 'ring-2 ring-red-500/80'
              : segIssues?.warnings
                ? 'ring-1 ring-amber-400/70'
                : '';

            return (
              <div
                key={seg.id}
                onMouseDown={() => {
                  setDraggingId(seg.id);
                  onSelectSegment(seg.id);
                }}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_WIDTH,
                  minHeight: NODE_HEIGHT,
                }}
                className={`absolute rounded-md px-3 py-2 border cursor-grab active:cursor-grabbing select-none transition-colors ${
                  isSelected
                    ? 'bg-slate-800 border-indigo-400 shadow-lg'
                    : 'bg-slate-900/95 border-slate-700 hover:border-slate-500'
                } ${ringClass}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {seg.title}
                  </span>
                  {isEntry && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                      entry
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span className="truncate">{seg.id}</span>
                  <span>{cueCount} cue{cueCount === 1 ? '' : 's'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};