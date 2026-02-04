interface Props {
  graph: any;
  isMultigraph: boolean;
  currentVertex?: number;
  outputEdges?: [number, number][];
  currentStep?: any;
  totalSteps?: number;
}

const C = {
  card: '#161922',
  cardBorder: '#252a36',
  text: '#c8cdd8',
  textDim: '#606878',
  tertiary: '#7c6cff',
  green: '#4ade6e',
  red: '#ff6b6b',
  gold: '#f0c448',
};

export default function GraphVisualization({
  graph,
  isMultigraph,
  currentVertex,
  outputEdges = [],
  currentStep,
  totalSteps = 0,
}: Props) {
  if (!graph || !graph.vertices || graph.vertices.length === 0) {
    return (
      <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 24, textAlign: 'center' }}>
        <p style={{ color: C.textDim, margin: 0 }}>No graph to visualize</p>
      </div>
    );
  }

  const vertices = graph.vertices || [];
  const edges = graph.edges || [];
  const n = vertices.length;

  // Circle layout - larger canvas, bigger radius
  const svgSize = 500;
  const radius = Math.min(180, Math.max(100, 240 - n * 5));
  const cx = svgSize / 2;
  const cy = svgSize / 2;

  const positions: Record<number, { x: number; y: number }> = {};
  vertices.forEach((v: number, i: number) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    positions[v] = {
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    };
  });

  // Build edge groups for proper rendering
  const edgeList: Array<{ from: number; to: number; multiplicity: number; index: number }> = [];
  const edgeMap: Record<string, number> = {};

  edges.forEach((e: any, idx: number) => {
    const key = `${e.from}-${e.to}`;
    const mult = isMultigraph ? e.weight || 1 : 1;

    if (!edgeMap[key]) {
      edgeMap[key] = edgeList.length;
      edgeList.push({ from: e.from, to: e.to, multiplicity: mult, index: idx });
    } else {
      edgeList[edgeMap[key]].multiplicity += mult;
    }
  });

  const outputSet = new Set(outputEdges.map((e) => `${e[0]}-${e[1]}`));

  // Extract step information
  let highlightedVertex = currentVertex;
  let highlightedEdges = new Set<string>();
  let stepMessage = '';

  if (currentStep) {
    if (currentStep.type === 'visit' || currentStep.type === 'start') {
      highlightedVertex = currentStep.vertex;
      stepMessage = currentStep.type === 'start'
        ? `Starting from vertex ${currentStep.vertex}`
        : `Visiting vertex ${currentStep.vertex}`;
    } else if (currentStep.type === 'traverse') {
      highlightedVertex = currentStep.to;
      highlightedEdges.add(`${currentStep.from}-${currentStep.to}`);
      stepMessage = `Traversing edge ${currentStep.from} → ${currentStep.to}`;
    } else if (currentStep.type === 'backtrack') {
      highlightedVertex = currentStep.vertex || currentStep.from;
      if (currentStep.from !== undefined && currentStep.to !== undefined) {
        highlightedEdges.add(`${currentStep.from}-${currentStep.to}`);
        stepMessage = `Backtracking via edge ${currentStep.from} → ${currentStep.to}`;
      } else {
        stepMessage = `Backtracking from vertex ${currentStep.vertex}`;
      }
    } else if (currentStep.type === 'end') {
      stepMessage = `Cycle complete! Found ${currentStep.cycle?.length || 0} vertices`;
    }
  };

  return (
    <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16 }}>
      <svg width={svgSize} height={svgSize} style={{ display: 'block', margin: '0 auto', background: '#0f1117', borderRadius: 8 }}>
        <defs>
          <marker id="arrowDefault" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <polygon points="0 0, 6 3, 0 6" fill={C.textDim} />
          </marker>
          <marker id="arrowOutput" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <polygon points="0 0, 6 3, 0 6" fill={C.green} />
          </marker>
          <marker id="arrowCurrent" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <polygon points="0 0, 6 3, 0 6" fill={C.tertiary} />
          </marker>
        </defs>

        {/* Draw edges */}
        {edgeList.map((e, idx) => {
          const p1 = positions[e.from];
          const p2 = positions[e.to];
          if (!p1 || !p2) return null;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const nx = -dy / len;
          const ny = dx / len;

          // Curve offset for multiple edges
          const offset = e.multiplicity > 1 ? (e.multiplicity - 1) * 8 : 0;
          const bend = offset / 2;

          const sx = p1.x + (dx / len) * 8;
          const sy = p1.y + (dy / len) * 8;
          const ex = p2.x - (dx / len) * 8;
          const ey = p2.y - (dy / len) * 8;

          const mx = (sx + ex) / 2 + nx * bend;
          const my = (sy + ey) / 2 + ny * bend;

          const isOutput = outputSet.has(`${e.from}-${e.to}`);
          const isHighlighted = highlightedEdges.has(`${e.from}-${e.to}`);
          const color = isHighlighted ? C.tertiary : isOutput ? C.green : C.textDim;
          const strokeWidth = isHighlighted ? 3 : isOutput ? 2.5 : 1.5;
          const opacity = isHighlighted ? 1 : isOutput ? 0.9 : 0.4;

          return (
            <g key={`edge-${idx}`}>
              <path
                d={bend === 0 ? `M${sx},${sy} L${ex},${ey}` : `M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
                stroke={color}
                strokeWidth={strokeWidth}
                fill="none"
                opacity={opacity}
                markerEnd={`url(#arrow${isHighlighted ? 'Current' : isOutput ? 'Output' : 'Default'})`}
              />
              {e.multiplicity > 1 && isMultigraph && (
                <text
                  x={(sx + ex) / 2 + nx * (bend + 12)}
                  y={(sy + ey) / 2 + ny * (bend + 12)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="10"
                  fill={C.textDim}
                  fontWeight="600"
                >
                  ×{e.multiplicity}
                </text>
              )}
            </g>
          );
        })}

        {/* Draw vertices */}
        {vertices.map((v: number) => {
          const p = positions[v];
          if (!p) return null;
          const isCurrent = v === highlightedVertex;

          return (
            <g key={`vertex-${v}`}>
              {isCurrent && <circle cx={p.x} cy={p.y} r="16" fill={C.tertiary} opacity="0.15" />}
              <circle
                cx={p.x}
                cy={p.y}
                r="12"
                fill={isCurrent ? C.tertiary : '#0f1117'}
                stroke={isCurrent ? C.tertiary : C.cardBorder}
                strokeWidth={isCurrent ? 2.5 : 1.5}
              />
              <text
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="11"
                fill={isCurrent ? '#fff' : C.text}
                fontWeight="700"
                fontFamily="'Poppins', sans-serif"
              >
                {v}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Info */}
      <div style={{ marginTop: 12, fontSize: 11, color: C.textDim, lineHeight: 1.8 }}>
        {stepMessage && (
          <div style={{ marginBottom: 8, padding: '6px 8px', background: C.cardBorder, borderRadius: 4, color: C.text, fontSize: 12, fontWeight: 600 }}>
            {stepMessage}
          </div>
        )}
        <div>
          <strong>Vertices:</strong> {vertices.length}
        </div>
        <div>
          <strong>Edges:</strong> {edges.length}
        </div>
        <div>
          <strong>Output edges:</strong> {outputEdges.length}
        </div>
      </div>
    </div>
  );
}
