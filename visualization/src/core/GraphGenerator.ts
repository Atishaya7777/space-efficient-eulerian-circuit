import { DirectedGraph } from './Graph';

export interface GraphGeneratorOptions {
  numVertices: number;
  edgeDensity: number; // 0 to 1
  isMultigraph: boolean;
  maxMultiplicity?: number; // For multigraphs
  ensureEulerian: boolean;
}

export function generateRandomGraph(options: GraphGeneratorOptions): DirectedGraph {
  const {
    numVertices,
    edgeDensity,
    isMultigraph,
    maxMultiplicity = 3,
    ensureEulerian,
  } = options;
  
  const graph = new DirectedGraph(isMultigraph);
  
  // Add vertices
  for (let i = 0; i < numVertices; i++) {
    graph.addVertex(i, `v${i}`);
  }
  
  if (ensureEulerian) {
    return generateEulerianGraph(numVertices, edgeDensity, isMultigraph, maxMultiplicity);
  }
  
  // Generate random edges based on density
  const maxPossibleEdges = numVertices * numVertices;
  const targetEdges = Math.floor(maxPossibleEdges * edgeDensity);
  
  const addedEdges = new Set<string>();
  
  for (let i = 0; i < targetEdges; i++) {
    const from = Math.floor(Math.random() * numVertices);
    const to = Math.floor(Math.random() * numVertices);
    const edgeKey = `${from}-${to}`;
    
    if (!addedEdges.has(edgeKey) || isMultigraph) {
      const multiplicity = isMultigraph ? Math.floor(Math.random() * maxMultiplicity) + 1 : 1;
      graph.addEdge(from, to, multiplicity);
      addedEdges.add(edgeKey);
    }
  }
  
  return graph;
}

function generateEulerianGraph(
  numVertices: number,
  edgeDensity: number,
  isMultigraph: boolean,
  maxMultiplicity: number
): DirectedGraph {
  const graph = new DirectedGraph(isMultigraph);
  
  // Add vertices
  for (let i = 0; i < numVertices; i++) {
    graph.addVertex(i, `v${i}`);
  }
  
  // First, create a simple cycle to ensure connectivity
  for (let i = 0; i < numVertices; i++) {
    const next = (i + 1) % numVertices;
    graph.addEdge(i, next, 1);
  }
  
  // Calculate target number of edges based on density
  const maxPossibleEdges = numVertices * numVertices;
  const targetEdges = Math.floor(maxPossibleEdges * edgeDensity);
  const remainingEdges = targetEdges - numVertices; // Subtract the cycle edges
  
  // Add random edges while maintaining in-degree = out-degree
  // We add edges in pairs to maintain balance
  const pairsToAdd = Math.floor(remainingEdges / 2);
  
  for (let i = 0; i < pairsToAdd; i++) {
    const v1 = Math.floor(Math.random() * numVertices);
    const v2 = Math.floor(Math.random() * numVertices);
    
    if (v1 !== v2) {
      const multiplicity = isMultigraph ? Math.floor(Math.random() * maxMultiplicity) + 1 : 1;
      
      // Add edge from v1 to v2
      graph.addEdge(v1, v2, multiplicity);
      // Add edge from v2 to v1 to maintain balance
      graph.addEdge(v2, v1, multiplicity);
    }
  }
  
  return graph;
}

// Predefined test cases
export interface TestCase {
  name: string;
  category: 'sparse' | 'dense' | 'multigraph' | 'adversarial';
  description: string;
  graph: DirectedGraph;
}

export function getTestCases(): TestCase[] {
  const testCases: TestCase[] = [];
  
  // Sparse graph - Simple cycle
  const sparse1 = new DirectedGraph(false);
  for (let i = 0; i < 5; i++) {
    sparse1.addVertex(i, `v${i}`);
  }
  for (let i = 0; i < 5; i++) {
    sparse1.addEdge(i, (i + 1) % 5, 1);
  }
  testCases.push({
    name: 'Simple 5-Cycle',
    category: 'sparse',
    description: 'Basic Eulerian cycle with 5 vertices',
    graph: sparse1,
  });
  
  // Sparse graph - Two interlocked cycles
  const sparse2 = new DirectedGraph(false);
  for (let i = 0; i < 6; i++) {
    sparse2.addVertex(i, `v${i}`);
  }
  // First cycle: 0->1->2->0
  sparse2.addEdge(0, 1, 1);
  sparse2.addEdge(1, 2, 1);
  sparse2.addEdge(2, 0, 1);
  // Second cycle: 0->3->4->0
  sparse2.addEdge(0, 3, 1);
  sparse2.addEdge(3, 4, 1);
  sparse2.addEdge(4, 0, 1);
  testCases.push({
    name: 'Two Interlocked Cycles',
    category: 'sparse',
    description: 'Two cycles sharing a common vertex',
    graph: sparse2,
  });
  
  // Dense graph
  const dense1 = generateEulerianGraph(8, 0.4, false, 1);
  testCases.push({
    name: 'Dense 8-Vertex Graph',
    category: 'dense',
    description: 'High edge density Eulerian graph',
    graph: dense1,
  });
  
  // Multigraph - High multiplicity
  const multi1 = new DirectedGraph(true);
  for (let i = 0; i < 4; i++) {
    multi1.addVertex(i, `v${i}`);
  }
  multi1.addEdge(0, 1, 5);
  multi1.addEdge(1, 2, 5);
  multi1.addEdge(2, 3, 5);
  multi1.addEdge(3, 0, 5);
  testCases.push({
    name: 'High Multiplicity Cycle',
    category: 'multigraph',
    description: '4-vertex cycle with multiplicity 5',
    graph: multi1,
  });
  
  // Multigraph - Mixed multiplicities
  const multi2 = new DirectedGraph(true);
  for (let i = 0; i < 5; i++) {
    multi2.addVertex(i, `v${i}`);
  }
  multi2.addEdge(0, 1, 1);
  multi2.addEdge(1, 2, 3);
  multi2.addEdge(2, 3, 8); // High multiplicity
  multi2.addEdge(3, 4, 2);
  multi2.addEdge(4, 0, 1);
  // Balance the degrees
  multi2.addEdge(0, 2, 2);
  multi2.addEdge(2, 0, 2);
  multi2.addEdge(1, 3, 5);
  multi2.addEdge(3, 1, 5);
  testCases.push({
    name: 'Mixed Multiplicities',
    category: 'multigraph',
    description: 'Graph with varying edge multiplicities (1 to 8)',
    graph: multi2,
  });
  
  // Adversarial - Long chain
  const adv1 = new DirectedGraph(false);
  const chainLength = 20;
  for (let i = 0; i < chainLength; i++) {
    adv1.addVertex(i, `v${i}`);
  }
  for (let i = 0; i < chainLength; i++) {
    adv1.addEdge(i, (i + 1) % chainLength, 1);
  }
  testCases.push({
    name: 'Long Chain (20 vertices)',
    category: 'adversarial',
    description: 'Tests linear traversal performance',
    graph: adv1,
  });
  
  // Adversarial - Complete directed graph (small)
  const adv2 = new DirectedGraph(false);
  const completeSize = 6;
  for (let i = 0; i < completeSize; i++) {
    adv2.addVertex(i, `v${i}`);
  }
  // Add all possible edges (except self-loops) in both directions
  for (let i = 0; i < completeSize; i++) {
    for (let j = 0; j < completeSize; j++) {
      if (i !== j) {
        adv2.addEdge(i, j, 1);
        adv2.addEdge(j, i, 1);
      }
    }
  }
  testCases.push({
    name: 'Complete Graph (6 vertices)',
    category: 'adversarial',
    description: 'All possible edges between vertices',
    graph: adv2,
  });
  
  return testCases;
}
