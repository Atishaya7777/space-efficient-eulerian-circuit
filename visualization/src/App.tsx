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

export default App;import { useEffect, useMemo, useState } from 'react';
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
  export default App;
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
        {/* Header */}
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

          {/* Tabs */}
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

        {/* VISUALIZE TAB */}
        {tab === 'visualize' && (
          <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
            {/* Controls */}
            <div>
              {/* Random Graph Generation */}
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

              {/* Graph Mode */}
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

              {/* Graph Editor */}
              <GraphEditor isMultigraph={isMultigraph} initialGraph={graph} onGraphChange={setGraph} />

              {/* Algorithm Selection */}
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

              {/* Run Algorithm */}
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

            {/* Main Content */}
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

                  {/* Animation Controls */}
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

        {/* BENCHMARK TAB */}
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
    const radius = (size - 2 * pad) / 2;
    const cx = size / 2;
    const cy = size / 2;
    const r = n <= 12 ? 14 : 10;

    const positions = Array(n).fill(0).map((_, i) => {
        const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
        return {
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle)
        };
    });

    return (
        <svg width={size} height={size} style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.cardBorder}` }}>
            {/* Edges */}
            {Array(n).fill(0).map((_, i) =>
                adj[i]?.map((j: number, idx: number) => {
                    const p1 = positions[i];
                    const p2 = positions[j];
                    const isOutput = outputEdges.some((e: any) => e[0] === i && e[1] === j);
                    return (
                        <line
                            key={`edge-${i}-${j}-${idx}`}
                            x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                            stroke={isOutput ? C.green : C.cardBorder}
                            strokeWidth={isOutput ? 2.5 : 1}
                            opacity={isOutput ? 1 : 0.3}
                        />
                    );
                })
            )}
            {/* Vertices */}
            {positions.map((p: any, i: number) => (
                <circle
                    key={`v-${i}`}
                    cx={p.x} cy={p.y} r={r}
                    fill={current === i ? C.tertiary : C.secondary}
                    stroke={current === i ? C.gold : C.textDim}
                    strokeWidth={current === i ? 2 : 1}
                />
            ))}
            {/* Labels */}
            {positions.map((p: any, i: number) => (
                <text
                    key={`label-${i}`}
                    x={p.x} y={p.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                    fontSize={n <= 12 ? 11 : 9}
                    fontWeight="700"
                >
                    {i}
                </text>
            ))}
        </svg>
    );
};

const BenchmarkChart = ({ results }: any) => {
    const width = 300;
    const height = 200;
    const pad = 30;
    const chartW = width - 2 * pad;
    const chartH = height - 2 * pad;

    if (!results || results.length === 0) {
        return (
            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16 }}>
                <p style={{ margin: 0, color: C.textDim, fontSize: 12 }}>No results to display</p>
            </div>
        );
    }

    const memMax = Math.max(...results.map((r: any) => r.peakMemory || 1));
    const timeMax = Math.max(...results.map((r: any) => r.time || 1));

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Memory Chart */}
            <svg width={width} height={height} style={{ background: C.card, borderRadius: 8, border: `1px solid ${C.cardBorder}` }}>
                <text x={pad} y={15} fontSize="11" fontWeight="700" fill={C.textDim}>Memory (bytes)</text>
                {results.map((r: any, i: number) => {
                    const barH = (r.peakMemory / memMax) * chartH;
                    const x = pad + (i / results.length) * chartW + 5;
                    const y = pad + chartH - barH;
                    const name = r.name || ['Stack', 'Linked', 'Efficient'][i] || '';
                    return (
                        <g key={`mem-${i}`}>
                            <rect x={x} y={y} width={chartW / results.length - 10} height={barH} fill={[C.red, C.gold, C.green][i]} opacity="0.8" />
                            <text x={x + (chartW / results.length - 10) / 2} y={pad + chartH + 15} textAnchor="middle" fontSize="10" fill={C.textDim}>{name}</text>
                        </g>
                    );
                })}
            </svg>

            {/* Time Chart */}
            <svg width={width} height={height} style={{ background: C.card, borderRadius: 8, border: `1px solid ${C.cardBorder}` }}>
                <text x={pad} y={15} fontSize="11" fontWeight="700" fill={C.textDim}>Time (ms)</text>
                {results.map((r: any, i: number) => {
                    const barH = (r.time / timeMax) * chartH;
                    const x = pad + (i / results.length) * chartW + 5;
                    const y = pad + chartH - barH;
                    const name = r.name || ['Stack', 'Linked', 'Efficient'][i] || '';
                    return (
                        <g key={`time-${i}`}>
                            <rect x={x} y={y} width={chartW / results.length - 10} height={barH} fill={[C.red, C.gold, C.green][i]} opacity="0.8" />
                            <text x={x + (chartW / results.length - 10) / 2} y={pad + chartH + 15} textAnchor="middle" fontSize="10" fill={C.textDim}>{name}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
};

// ============================================================================
// MAIN APP
// ============================================================================

function App() {
    const [tab, setTab] = useState<'visualize' | 'benchmark'>('visualize');
    const [graphType, setGraphType] = useState<'circle' | 'complete' | 'dense' | 'random'>('circle');
    const [graphSize, setGraphSize] = useState(6);
    const [adj, setAdj] = useState(generateCircleGraph(6));
    const [algoChoice, setAlgoChoice] = useState<'stack' | 'efficient' | 'linked'>('efficient');
    const [algoResult, setAlgoResult] = useState<any>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [animationSteps, setAnimationSteps] = useState<any[]>([]);
    const [currentStep, setCurrentStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [benchResults, setBenchResults] = useState<any[]>([]);

    const generateGraph = (type: string, size: number) => {
        setGraphType(type as any);
        setGraphSize(size);
        let newAdj: number[][];
        switch (type) {
            case 'circle':
                newAdj = generateCircleGraph(size);
                break;
            case 'complete':
                newAdj = generateCompleteEvenGraph(size);
                break;
            case 'dense':
                newAdj = generateDenseMultigraph(size, 3);
                break;
            case 'random':
                newAdj = generateRandom(size, Math.floor(size * 1.5));
                break;
            default:
                newAdj = generateCircleGraph(size);
        }
        setAdj(newAdj);
        setAlgoResult(null);
        setAnimationSteps([]);
        setCurrentStep(0);
        setIsPlaying(false);
    };

    const runAlgorithm = () => {
        setIsRunning(true);
        setCurrentStep(0);
        setIsPlaying(false);

        let result: any;
        if (algoChoice === 'efficient') {
            result = runSpaceEfficient(adj, false);
        } else if (algoChoice === 'stack') {
            result = runStandardStack(adj, false);
        } else {
            result = runLinkedList(adj, false);
        }

        const steps: any[] = [{ type: 'start', current: 0 }];
        result.steps.forEach((s: any) => steps.push({ type: 'progress', ...s }));
        steps.push({ type: 'end', total: result.cycle.length });

        setAnimationSteps(steps);
        setAlgoResult(result);
        setIsRunning(false);
    };

    const runBenchmark = () => {
        setIsRunning(true);
        const results = [];
        [
            { name: 'Stack', fn: runStandardStack },
            { name: 'Linked', fn: runLinkedList },
            { name: 'Efficient', fn: runSpaceEfficient }
        ].forEach(({ name, fn }) => {
            const res = fn(adj, false);
            results.push({ name, ...res });
        });
        setBenchResults(results);
        setIsRunning(false);
    };

    const fontFamily = "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    return (
        <div style={{ background: C.bg, minHeight: '100vh', color: C.text, fontFamily, padding: 24 }}>
            <div style={{ maxWidth: 1200, margin: '0 auto' }}>
                {/* Header */}
                <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 10, letterSpacing: 3, color: C.tertiary, textTransform: 'uppercase', marginBottom: 6, fontWeight: 700 }}>
                        arxiv 2508.05251
                    </div>
                    <h1 style={{ margin: 0, fontSize: 32, fontWeight: 700, color: C.primary, lineHeight: 1.2, marginBottom: 8 }}>
                        Space-Efficient Hierholzer
                    </h1>
                    <p style={{ margin: 0, fontSize: 13, color: C.textDim, marginBottom: 20 }}>
                        Eulerian Cycles in O(m) Time & O(n) Space — Interactive Visualization & Benchmarking
                    </p>

                    {/* Tabs */}
                    <div style={{ display: 'flex', gap: 6, background: C.card, borderRadius: 8, padding: 4, border: `1px solid ${C.cardBorder}`, width: 'fit-content' }}>
                        {[{ id: 'visualize', label: 'Visualize' }, { id: 'benchmark', label: 'Benchmark' }].map(t => (
                            <button
                                key={t.id}
                                onClick={() => setTab(t.id as any)}
                                style={{
                                    padding: '8px 18px',
                                    border: 'none',
                                    borderRadius: 6,
                                    cursor: 'pointer',
                                    fontSize: 13,
                                    fontWeight: 600,
                                    letterSpacing: 0.5,
                                    background: tab === t.id ? C.tertiary : 'transparent',
                                    color: tab === t.id ? '#fff' : C.textDim,
                                    transition: 'all 0.2s',
                                }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* VISUALIZE TAB */}
                {tab === 'visualize' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
                        {/* Control Panel */}
                        <div>
                            {/* Graph Types */}
                            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
                                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                                    Graph Type
                                </div>
                                {[{ id: 'circle', label: 'Circle' }, { id: 'complete', label: 'Complete' }, { id: 'dense', label: 'Dense' }, { id: 'random', label: 'Random' }].map(gt => (
                                    <label key={gt.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
                                        <input type="radio" checked={graphType === gt.id} onChange={() => generateGraph(gt.id, graphSize)} style={{ accentColor: C.tertiary } as any} />
                                        <span style={{ fontSize: 12 }}>{gt.label}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Graph Size */}
                            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
                                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                                    Size
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                    {[4, 6, 10, 15].map(sz => (
                                        <button
                                            key={sz}
                                            onClick={() => generateGraph(graphType, sz)}
                                            style={{
                                                padding: '8px 12px',
                                                background: graphSize === sz ? C.tertiary : C.cardBorder,
                                                color: graphSize === sz ? '#fff' : C.text,
                                                border: 'none',
                                                borderRadius: 6,
                                                cursor: 'pointer',
                                                fontSize: 12,
                                                fontWeight: 600,
                                            }}
                                        >
                                            {sz}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Algorithm Selection */}
                            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 12 }}>
                                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10, fontWeight: 700 }}>
                                    Algorithm
                                </div>
                                {[
                                    { id: 'stack', label: 'Stack-Based', color: C.red },
                                    { id: 'linked', label: 'Linked List', color: C.gold },
                                    { id: 'efficient', label: 'Space-Efficient', color: C.green }
                                ].map(algo => (
                                    <label key={algo.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
                                        <input type="radio" checked={algoChoice === algo.id} onChange={() => setAlgoChoice(algo.id as any)} style={{ accentColor: algo.color } as any} />
                                        <span style={{ fontSize: 12, color: algoChoice === algo.id ? algo.color : C.text }}>{algo.label}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Run Button */}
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
                        </div>

                        {/* Main Visualization Area */}
                        <div>
                            <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 16 }}>
                                <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12, fontWeight: 700 }}>
                                    Graph Visualization
                                </div>
                                <GraphViz
                                    adj={adj}
                                    current={animationSteps[currentStep]?.current ?? -1}
                                    outputEdges={algoResult?.cycle?.slice(0, Math.floor(currentStep / Math.max(animationSteps.length - 1, 1) * (algoResult?.cycle?.length || 0))) || []}
                                    n={adj.length}
                                />
                            </div>

                            {/* Animation Controls */}
                            {animationSteps.length > 0 && (
                                <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16, marginBottom: 16 }}>
                                    <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12, fontWeight: 700 }}>
                                        Animation ({currentStep + 1} / {animationSteps.length})
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                                        <button
                                            onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                                            disabled={currentStep === 0}
                                            style={{ padding: '8px 12px', background: C.secondary, color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600, opacity: currentStep === 0 ? 0.5 : 1 }}
                                        >
                                            ← Previous
                                        </button>
                                        <button
                                            onClick={() => setIsPlaying(!isPlaying)}
                                            style={{ flex: 1, padding: '8px 12px', background: isPlaying ? C.red : C.green, color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                                        >
                                            {isPlaying ? '⏸ Pause' : '▶ Play'}
                                        </button>
                                        <button
                                            onClick={() => setCurrentStep(Math.min(animationSteps.length - 1, currentStep + 1))}
                                            disabled={currentStep === animationSteps.length - 1}
                                            style={{ padding: '8px 12px', background: C.secondary, color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 600, opacity: currentStep === animationSteps.length - 1 ? 0.5 : 1 }}
                                        >
                                            Next →
                                        </button>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max={animationSteps.length - 1}
                                        value={currentStep}
                                        onChange={(e) => setCurrentStep(parseInt(e.target.value))}
                                        style={{ width: '100%', accentColor: C.tertiary } as any}
                                    />
                                </div>
                            )}

                            {/* Results */}
                            {algoResult && (
                                <div style={{ background: C.card, border: `2px solid ${C.green}`, borderRadius: 10, padding: 16 }}>
                                    <h3 style={{ margin: '0 0 12px', color: C.green, fontSize: 14, fontWeight: 700 }}>Results</h3>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12 }}>
                                        <div>
                                            <div style={{ color: C.textDim, marginBottom: 4 }}>Cycle Length</div>
                                            <div style={{ fontWeight: 700, color: C.text }}>{algoResult.edgeCount} edges</div>
                                        </div>
                                        <div>
                                            <div style={{ color: C.textDim, marginBottom: 4 }}>Time</div>
                                            <div style={{ fontWeight: 700, color: C.text }}>{algoResult.time.toFixed(3)} ms</div>
                                        </div>
                                        <div>
                                            <div style={{ color: C.textDim, marginBottom: 4 }}>Memory</div>
                                            <div style={{ fontWeight: 700, color: C.text }}>{(algoResult.peakMemory / 1024).toFixed(1)} KB</div>
                                        </div>
                                        <div>
                                            <div style={{ color: C.textDim, marginBottom: 4 }}>Steps</div>
                                            <div style={{ fontWeight: 700, color: C.text }}>{algoResult.steps.length}</div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* BENCHMARK TAB */}
                {tab === 'benchmark' && (
                    <div>
                        <div style={{ marginBottom: 20 }}>
                            <button
                                onClick={runBenchmark}
                                disabled={isRunning}
                                style={{
                                    padding: '12px 24px',
                                    background: isRunning ? C.textDim : C.green,
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: 8,
                                    cursor: isRunning ? 'not-allowed' : 'pointer',
                                    fontSize: 13,
                                    fontWeight: 700,
                                }}
                            >
                                {isRunning ? 'Running Benchmark...' : 'Run Benchmark'}
                            </button>
                        </div>

                        {benchResults.length > 0 && (
                            <div>
                                <div style={{ marginBottom: 16 }}>
                                    <h2 style={{ margin: '0 0 16px', color: C.primary, fontSize: 20, fontWeight: 700 }}>Benchmark Results</h2>
                                    <BenchmarkChart results={benchResults} />
                                </div>
                                <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16 }}>
                                    <h3 style={{ margin: '0 0 12px', color: C.primary, fontSize: 14, fontWeight: 700 }}>Detailed Results</h3>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                                        {benchResults.map((r: any) => (
                                            <div key={r.name} style={{ background: C.cardBorder, borderRadius: 6, padding: 12 }}>
                                                <div style={{ fontWeight: 700, marginBottom: 8, color: C.primary }}>{r.name}</div>
                                                <div style={{ fontSize: 11, color: C.textDim, marginBottom: 4 }}>Time: <span style={{ color: C.text, fontWeight: 600 }}>{r.time.toFixed(3)} ms</span></div>
                                                <div style={{ fontSize: 11, color: C.textDim }}>Memory: <span style={{ color: C.text, fontWeight: 600 }}>{(r.peakMemory / 1024).toFixed(1)} KB</span></div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Auto-play animation */}
            {isPlaying && animationSteps.length > 0 && currentStep < animationSteps.length - 1 && (
                <AnimationTicker currentStep={currentStep} setCurrentStep={setCurrentStep} animationSteps={animationSteps} />
            )}
        </div>
    );
}

const AnimationTicker = ({ currentStep, setCurrentStep, animationSteps }: any) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            if (currentStep < animationSteps.length - 1) {
                setCurrentStep(currentStep + 1);
            }
        }, 280);
        return () => clearTimeout(timer);
    }, [currentStep, animationSteps.length, setCurrentStep]);

    return null;
};

export default App;
