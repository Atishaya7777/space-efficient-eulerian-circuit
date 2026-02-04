import { DirectedGraph } from './Graph';

export interface ValidationResult {
  isEulerian: boolean;
  isStronglyConnected: boolean;
  degreeViolations: Array<{
    vertexId: number;
    inDegree: number;
    outDegree: number;
  }>;
  weaklyConnectedComponents: number[][];
}

export function validateEulerianGraph(graph: DirectedGraph): ValidationResult {
  const degreeViolations: Array<{
    vertexId: number;
    inDegree: number;
    outDegree: number;
  }> = [];

  // Check in-degree = out-degree for all vertices
  graph.vertices.forEach((_, vertexId) => {
    const inDegree = graph.getInDegree(vertexId);
    const outDegree = graph.getOutDegree(vertexId);
    
    if (inDegree !== outDegree) {
      degreeViolations.push({ vertexId, inDegree, outDegree });
    }
  });

  // Check strong connectivity using Tarjan's algorithm
  const isStronglyConnected = checkStrongConnectivity(graph);
  
  // Find weakly connected components
  const weaklyConnectedComponents = findWeaklyConnectedComponents(graph);

  return {
    isEulerian: degreeViolations.length === 0 && isStronglyConnected,
    isStronglyConnected,
    degreeViolations,
    weaklyConnectedComponents,
  };
}

function checkStrongConnectivity(graph: DirectedGraph): boolean {
  if (graph.vertices.size === 0) return true;
  
  const firstVertex = Array.from(graph.vertices.keys())[0];
  
  // Check if all vertices are reachable from first vertex (forward)
  const reachableForward = new Set<number>();
  dfsForward(firstVertex, graph, reachableForward);
  
  if (reachableForward.size !== graph.vertices.size) {
    return false;
  }
  
  // Check if all vertices can reach first vertex (backward)
  const reachableBackward = new Set<number>();
  dfsBackward(firstVertex, graph, reachableBackward);
  
  return reachableBackward.size === graph.vertices.size;
}

function dfsForward(vertex: number, graph: DirectedGraph, visited: Set<number>): void {
  visited.add(vertex);
  
  const outEdges = graph.getOutgoingEdges(vertex);
  for (const edge of outEdges) {
    if (!visited.has(edge.to)) {
      dfsForward(edge.to, graph, visited);
    }
  }
}

function dfsBackward(vertex: number, graph: DirectedGraph, visited: Set<number>): void {
  visited.add(vertex);
  
  const inEdges = graph.getIncomingEdges(vertex);
  for (const edge of inEdges) {
    if (!visited.has(edge.from)) {
      dfsBackward(edge.from, graph, visited);
    }
  }
}

function findWeaklyConnectedComponents(graph: DirectedGraph): number[][] {
  const visited = new Set<number>();
  const components: number[][] = [];
  
  graph.vertices.forEach((_, vertexId) => {
    if (!visited.has(vertexId)) {
      const component: number[] = [];
      dfsUndirected(vertexId, graph, visited, component);
      components.push(component);
    }
  });
  
  return components;
}

function dfsUndirected(
  vertex: number,
  graph: DirectedGraph,
  visited: Set<number>,
  component: number[]
): void {
  visited.add(vertex);
  component.push(vertex);
  
  // Visit via outgoing edges
  const outEdges = graph.getOutgoingEdges(vertex);
  for (const edge of outEdges) {
    if (!visited.has(edge.to)) {
      dfsUndirected(edge.to, graph, visited, component);
    }
  }
  
  // Visit via incoming edges
  const inEdges = graph.getIncomingEdges(vertex);
  for (const edge of inEdges) {
    if (!visited.has(edge.from)) {
      dfsUndirected(edge.from, graph, visited, component);
    }
  }
}
