import { useEffect, useMemo, useState } from 'react';
import GraphEditor from './components/GraphEditor';
import GraphVisualization from './components/GraphVisualization';
import BenchmarkDashboard from './components/BenchmarkDashboard';
import { DirectedGraph } from './core/Graph';
import { generateRandomGraph } from './core/GraphGenerator';
import { spaceEfficientHierholzer } from './algorithms/SpaceEfficientHierholzer';
import { stackBasedHierholzer } from './algorithms/StackBasedHierholzer';
import { networkXStyleHierholzer } from './algorithms/NetworkXStyle';

const C = {
  bg: '#0f1117',
  card: '#161922',
  cardBorder: '#252a36',
  text: '#c8cdd8',
  textDim: '#606878',
  accent: '#7c6cff',
  accentDim: '#7c6cff44',
  green: '#4ade6e',
  greenDim: '#4ade6e33',
  red: '#ff6b6b',
  redDim: '#ff6b6b33',
  gold: '#f0c448',
  goldDim: '#f0c44833',
  blue: '#5bb8ff',
  blueDim: '#5bb8ff33',
};

type AlgoChoice = 'stack' | 'efficient' | 'networkx';

function App() {
  const [tab, setTab] = useState<'visualize' | 'benchmark'>('visualize');
  const [isMultigraph, setIsMultigraph] = useState(false);
  const [graph, setGraph] = useState<any>(null);
  const [algoChoice, setAlgoChoice] = useState<AlgoChoice>('efficient');
  const [algoResult, setAlgoResult] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [animationSteps, setAnimationSteps] = useState<any[]>([]);
  const [outputEdgesByStep, setOutputEdgesByStep] = useState<Array<[number, number][]>>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const fontFamily = "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  const buildDirectedGraph = (g: any) => {
    const dg = new DirectedGraph(isMultigraph);
    (g.vertices || []).forEach((v: number) => dg.addVertex(v, `v${v}`));
    (g.edges || []).forEach((e: any) => {
      const multiplicity = isMultigraph ? Math.max(1, e.weight || 1) : 1;
      dg.addEdge(e.from, e.to, multiplicity);
    });
    return dg;
  };

  const directedToEditorGraph = (dg: DirectedGraph) => {
    const vertices = Array.from(dg.vertices.keys()).sort((a, b) => a - b);
    const edges = dg.edges.map((e) => ({ from: e.from, to: e.to, weight: e.multiplicity }));
    return { vertices, edges };
  };

  const generateRandomEulerian = (size: 'small' | 'medium' | 'large') => {
    const presets = {
      small: { numVertices: 8, edgeDensity: 0.2 },
      medium: { numVertices: 15, edgeDensity: 0.3 },
      large: { numVertices: 25, edgeDensity: 0.35 },
    } as const;
    const preset = presets[size];
    const dg = generateRandomGraph({
      numVertices: preset.numVertices,
      edgeDensity: preset.edgeDensity,
      isMultigraph,
      maxMultiplicity: 3,
      ensureEulerian: true,
    });
    setGraph(directedToEditorGraph(dg));
    setAlgoResult(null);
    setAnimationSteps([]);
    setOutputEdgesByStep([]);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const buildVisualizationSteps = (steps: any[], cycle: any[]) => {
    if (!steps || steps.length === 0) {
      const fallback = [
        { type: 'start', vertex: graph?.vertices?.[0] ?? 0 },
        { type: 'end', cycle },
      ];
      return { visualSteps: fallback, outputByStep: [[], []] };
    }

    const visualSteps: any[] = [];
    const outputByStep: Array<[number, number][]> = [];
    const outputEdges: [number, number][] = [];

    visualSteps.push({ type: 'start', vertex: steps[0]?.currentVertex ?? graph?.vertices?.[0] ?? 0 });
    outputByStep.push([]);

    steps.forEach((step) => {
      const action = step.action || '';
      const traverseMatch = action.match(/Traversing.*\((\d+)\s*→\s*(\d+)\)/);
      const backtrackMatch = action.match(/Backtracking.*\((\d+)\s*→\s*(\d+)\)/);

      let type: 'visit' | 'traverse' | 'backtrack' = 'visit';
      let from: number | undefined;
      let to: number | undefined;

      if (traverseMatch) {
        type = 'traverse';
        from = parseInt(traverseMatch[1], 10);
        to = parseInt(traverseMatch[2], 10);
      } else if (backtrackMatch) {
        type = 'backtrack';
        from = parseInt(backtrackMatch[1], 10);
        to = parseInt(backtrackMatch[2], 10);
      }

      if (step.edgeOutput) {
        outputEdges.push([step.edgeOutput.from, step.edgeOutput.to]);
      }

      visualSteps.push({
        type,
        vertex: step.currentVertex,
        from,
        to,
      });
      outputByStep.push([...outputEdges]);
    });

    visualSteps.push({ type: 'end', cycle });
    outputByStep.push([...outputEdges]);

    return { visualSteps, outputByStep };
  };

  const runAlgorithm = () => {
    if (!graph || !graph.vertices || graph.vertices.length === 0) return;

    setIsRunning(true);
    setCurrentStep(0);
    setIsPlaying(false);

    const directedGraph = buildDirectedGraph(graph);

    try {
      let result: any = null;
      if (algoChoice === 'efficient') {
        result = spaceEfficientHierholzer(directedGraph, undefined, true);
      } else if (algoChoice === 'stack') {
        result = stackBasedHierholzer(directedGraph, undefined, true);
      } else {
        result = networkXStyleHierholzer(directedGraph, undefined, true);
      }

      const { visualSteps, outputByStep } = buildVisualizationSteps(result.steps || [], result.cycle || []);
      setAnimationSteps(visualSteps);
      setOutputEdgesByStep(outputByStep);

      setAlgoResult({
        algorithm: algoChoice,
        operationCount: (result.operations?.memoryOps || 0) + (result.operations?.edgeTraversals || 0),
        executionTime: result.executionTimeMs?.toFixed(3) || '0',
        cycleLength: result.cycle?.length || 0,
        valid: result.success,
        message: result.success ? 'Successfully found Eulerian cycle' : result.failureReason || 'Algorithm failed',
      });
    } catch (error: any) {
      setAlgoResult({
        algorithm: algoChoice,
        operationCount: 0,
        executionTime: '0',
        cycleLength: 0,
        valid: false,
        message: error.message || 'Algorithm error',
      });
      setAnimationSteps([]);
      setOutputEdgesByStep([]);
    } finally {
      setIsRunning(false);
    }
  };

  const handlePlayPause = () => {
    if (animationSteps.length === 0) return;
    setIsPlaying(!isPlaying);
  };

  const handleNextStep = () => {
    if (currentStep < animationSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  useEffect(() => {
    if (!isPlaying || animationSteps.length === 0) return;
    const timer = setTimeout(() => {
      if (currentStep < animationSteps.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        setIsPlaying(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, animationSteps]);

  const outputEdges = useMemo(() => {
    if (!outputEdgesByStep[currentStep]) return [] as [number, number][];
    return outputEdgesByStep[currentStep];
  }, [outputEdgesByStep, currentStep]);

  return (
    <div style={{ background: C.bg, minHeight: '100vh', color: C.text, fontFamily: fontFamily, padding: 24 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 10, letterSpacing: 3, color: C.accent, textTransform: 'uppercase', marginBottom: 6, fontWeight: 700 }}>
            arxiv 2508.05251
          </div>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 700, color: '#fff', lineHeight: 1.2, marginBottom: 8 }}>
            Space-Efficient Hierholzer
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: C.textDim, marginBottom: 20 }}>
            Eulerian Cycles in O(m) Time & O(n) Space — Interactive Visualization & Benchmarking
          </p>

          <div style={{ display: 'flex', gap: 6, background: C.card, borderRadius: 8, padding: 4, border: `1px solid ${C.cardBorder}`, width: 'fit-content' }}>
            <button
              onClick={() => setTab('visualize')}
              style={{
                padding: '8px 18px',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: 0.5,
                background: tab === 'visualize' ? C.accent : 'transparent',
                color: tab === 'visualize' ? '#fff' : C.textDim,
                transition: 'all 0.2s',
              }}
            >
              Visualize
            </button>
            <button
              onClick={() => setTab('benchmark')}
              style={{
                padding: '8px 18px',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: 0.5,
                background: tab === 'benchmark' ? C.accent : 'transparent',
                color: tab === 'benchmark' ? '#fff' : C.textDim,
                transition: 'all 0.2s',
              }}
            >
              Benchmark
            </button>
          </div>
        </div>

        {tab === 'visualize' && (
          <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
            <div>
              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                  Random Graphs
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    ['small', 'Small'],
                    ['medium', 'Medium'],
                    ['large', 'Large'],
                  ].map(([size, label]) => (
                    <button
                      key={size}
                      onClick={() => generateRandomEulerian(size as 'small' | 'medium' | 'large')}
                      style={{
                        padding: '8px 12px',
                        background: C.accent,
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                        transition: 'opacity 0.2s',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                  Graph Mode
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isMultigraph}
                    onChange={(e) => setIsMultigraph(e.target.checked)}
                    style={{ accentColor: C.accent } as any}
                  />
                  <span style={{ fontSize: 12 }}>Multigraph Mode</span>
                </label>
              </div>

              <GraphEditor isMultigraph={isMultigraph} initialGraph={graph} onGraphChange={setGraph} />

              <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginTop: 12, marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                  Algorithm
                </div>
                {[
                  ['stack', 'Stack-Based DFS', C.red],
                  ['efficient', 'Space-Efficient (Paper)', C.green],
                  ['networkx', 'NetworkX-Style', C.gold],
                ].map(([val, label, col]) => (
                  <label key={val} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      checked={algoChoice === val}
                      onChange={() => setAlgoChoice(val as AlgoChoice)}
                      style={{ accentColor: col } as any}
                    />
                    <span style={{ fontSize: 12, color: algoChoice === val ? col : C.text }}>{label}</span>
                  </label>
                ))}
              </div>

              {graph && (
                <button
                  onClick={runAlgorithm}
                  disabled={isRunning}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: isRunning ? C.textDim : C.green,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    cursor: isRunning ? 'not-allowed' : 'pointer',
                    fontSize: 13,
                    fontWeight: 700,
                    transition: 'all 0.2s',
                    opacity: isRunning ? 0.6 : 1,
                  }}
                >
                  {isRunning ? 'Running...' : 'Run Algorithm'}
                </button>
              )}
            </div>

            <div>
              {graph ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <GraphVisualization
                    graph={graph}
                    isMultigraph={isMultigraph}
                    outputEdges={outputEdges}
                    currentStep={animationSteps[currentStep]}
                    totalSteps={animationSteps.length}
                  />

                  {animationSteps.length > 0 && (
                    <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16 }}>
                      <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12, fontWeight: 700 }}>
                        Animation ({currentStep + 1} / {animationSteps.length})
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                        <button
                          onClick={handlePrevStep}
                          disabled={currentStep === 0}
                          style={{
                            padding: '8px 12px',
                            background: currentStep === 0 ? C.textDim : C.blue,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 6,
                            cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                            opacity: currentStep === 0 ? 0.5 : 1,
                          }}
                        >
                          ← Previous
                        </button>
                        <button
                          onClick={handlePlayPause}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: isPlaying ? C.red : C.green,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {isPlaying ? '⏸ Pause' : '▶ Play'}
                        </button>
                        <button
                          onClick={handleNextStep}
                          disabled={currentStep === animationSteps.length - 1}
                          style={{
                            padding: '8px 12px',
                            background: currentStep === animationSteps.length - 1 ? C.textDim : C.blue,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 6,
                            cursor: currentStep === animationSteps.length - 1 ? 'not-allowed' : 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                            opacity: currentStep === animationSteps.length - 1 ? 0.5 : 1,
                          }}
                        >
                          Next →
                        </button>
                      </div>
                      <div style={{ height: 6, background: C.cardBorder, borderRadius: 3, overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            background: C.accent,
                            width: `${((currentStep + 1) / animationSteps.length) * 100}%`,
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {algoResult && (
                    <div style={{ background: C.card, border: `2px solid ${C.green}`, borderRadius: 10, padding: 16 }}>
                      <h3 style={{ margin: '0 0 12px', color: C.green, fontSize: 14, fontWeight: 700 }}>Algorithm Results</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12 }}>
                        <div>
                          <div style={{ color: C.textDim, marginBottom: 4 }}>Algorithm</div>
                          <div style={{ fontWeight: 700, color: C.text }}>
                            {algoResult.algorithm === 'stack'
                              ? 'Stack-Based DFS'
                              : algoResult.algorithm === 'efficient'
                              ? 'Space-Efficient (Paper)'
                              : 'NetworkX-Style'}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: C.textDim, marginBottom: 4 }}>Operations</div>
                          <div style={{ fontWeight: 700, color: C.text }}>{algoResult.operationCount.toLocaleString()}</div>
                        </div>
                        <div>
                          <div style={{ color: C.textDim, marginBottom: 4 }}>Execution Time</div>
                          <div style={{ fontWeight: 700, color: C.text }}>{algoResult.executionTime} ms</div>
                        </div>
                        <div>
                          <div style={{ color: C.textDim, marginBottom: 4 }}>Cycle Length</div>
                          <div style={{ fontWeight: 700, color: C.text }}>{algoResult.cycleLength} edges</div>
                        </div>
                      </div>
                      <div style={{ marginTop: 12, padding: '8px 12px', background: C.greenDim, borderRadius: 6, color: C.green, fontSize: 12, fontWeight: 600 }}>
                        ✓ {algoResult.message}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 24, textAlign: 'center' }}>
                  <h2 style={{ margin: '0 0 8px', color: '#fff', fontSize: 18, fontWeight: 700 }}>Graph Visualization</h2>
                  <p style={{ margin: 0, color: C.textDim, lineHeight: 1.6 }}>
                    Create a graph using the editor or generate a random graph to begin.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'benchmark' && (
          <div>
            <BenchmarkDashboard />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
