import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeAutoLayout } from './computeAutoLayout';
import { GraphEdgesSvg } from './GraphEdgesSvg';
import { GraphNodeCard } from './GraphNodeCard';
import {
  buildGraphEdges,
  countCuesBySegment,
  getCanvasBounds,
  groupIssuesBySegment,
} from './graphSelectors';
import {
  NODE_HEIGHT,
  NODE_WIDTH,
  type BranchGraphProps,
} from '../../types/graphTypes';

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
        Math.min(
          Math.max(240, rect.width - NODE_WIDTH - 16),
          e.clientX - rect.left - NODE_WIDTH / 2
        )
      );
      const y = Math.max(
        16,
        Math.min(
          Math.max(120, rect.height - NODE_HEIGHT - 16),
          e.clientY - rect.top - NODE_HEIGHT / 2
        )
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

  const edges = useMemo(
    () => buildGraphEdges(segments, cues, segmentIdSet),
    [segments, cues, segmentIdSet]
  );
  const cueCountsBySegment = useMemo(() => countCuesBySegment(cues), [cues]);
  const issuesBySegment = useMemo(
    () => groupIssuesBySegment(issues),
    [issues]
  );
  const bounds = useMemo(
    () => getCanvasBounds(segments, nodePositions),
    [segments, nodePositions]
  );

  const handleStartDrag = (segmentId: string) => {
    setDraggingId(segmentId);
    onSelectSegment(segmentId);
  };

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
          <span className="text-slate-400 hidden sm:inline">
            Drag nodes to arrange
          </span>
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
          style={{ width: bounds.width, height: bounds.height }}
          className="relative"
        >
          <GraphEdgesSvg
            svgRef={svgRef}
            width={bounds.width}
            height={bounds.height}
            edges={edges}
            nodePositions={nodePositions}
          />

          {segments.map((seg, idx) => {
            const position = nodePositions[seg.id] ?? {
              x: 40 + (idx % 3) * 210,
              y: 40 + Math.floor(idx / 3) * 120,
            };

            return (
              <GraphNodeCard
                key={seg.id}
                segment={seg}
                position={position}
                isSelected={seg.id === selectedSegmentId}
                isEntry={seg.id === entrySegmentId}
                cueCount={cueCountsBySegment.get(seg.id) ?? 0}
                issues={issuesBySegment.get(seg.id)}
                onStartDrag={handleStartDrag}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};