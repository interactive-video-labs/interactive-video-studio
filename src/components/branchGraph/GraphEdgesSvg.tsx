import React from 'react';
import type { GraphNodePosition } from '../../schema/ivlabsSchema';
import { NODE_HEIGHT, NODE_WIDTH, type GraphEdge } from '../../types/graphTypes';

interface GraphEdgesSvgProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  width: number;
  height: number;
  edges: GraphEdge[];
  nodePositions: Record<string, GraphNodePosition>;
}

export const GraphEdgesSvg: React.FC<GraphEdgesSvgProps> = ({
  svgRef,
  width,
  height,
  edges,
  nodePositions,
}) => (
  <svg ref={svgRef} width={width} height={height} className="block">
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
);