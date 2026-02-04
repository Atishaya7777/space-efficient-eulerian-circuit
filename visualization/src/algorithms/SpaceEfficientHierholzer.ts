import { DirectedGraph, Edge } from '../core/Graph';
import { OperationCounter, AlgorithmResult, AlgorithmStep } from '../core/OperationCounter';

/**
 * Space-Efficient Hierholzer Algorithm (from paper)
 * Space complexity: O(n lg m) bits
 * Time complexity: O(m)
 */
export function spaceEfficientHierholzer(
  graph: DirectedGraph,
  startVertex?: number,
  recordSteps: boolean = false
): AlgorithmResult {
  const counter = new OperationCounter();
  const startTime = performance.now();
  const steps: AlgorithmStep[] = [];
  const cycle: Array<{ from: number; to: number; edgeId: string }> = [];
  
  try {
    const n = graph.vertices.size;
    const m = graph.getTotalEdges();
    
    if (n === 0 || m === 0) {
      return {
        success: false,
        cycle: [],
        operations: counter.getStats(),
        executionTimeMs: performance.now() - startTime,
        failureReason: 'Empty graph',
      };
    }
    
    // Initialize data structures
    const start = startVertex ?? Array.from(graph.vertices.keys())[0];
    
    // next[v] tracks how many incoming edges have been traversed for vertex v
    const next: number[] = new Array(n + 1).fill(0);
    counter.recordMemoryOp(n + 1); // Allocation
    
    // visited[v] = true when vertex v is first reached
    const visited: boolean[] = new Array(n + 1).fill(false);
    counter.recordMemoryOp(n + 1); // Allocation
    
    // skipped[v] = true when we've used non-Red edges from v
    const skipped: boolean[] = new Array(n + 1).fill(false);
    counter.recordMemoryOp(n + 1); // Allocation
    
    // B[v] stores the predecessor edge that first reached v (Red edge)
    const B: Array<Edge | null> = new Array(n + 1).fill(null);
    counter.recordMemoryOp(n + 1); // Allocation
    
    // Build vertex ID mapping
    const vertexIds = Array.from(graph.vertices.keys());
    const idToIndex = new Map<number, number>();
    vertexIds.forEach((id, idx) => {
      idToIndex.set(id, idx);
      counter.recordMemoryOp(1);
    });
    
    let current = start;
    let stepNumber = 0;
    
    visited[idToIndex.get(current)!] = true;
    counter.recordMemoryOp(2); // Read index, write visited
    
    // Main loop: traverse edges in reverse (following incoming edges)
    while (true) {
      const currentIdx = idToIndex.get(current)!;
      counter.recordMemoryOp(1); // Read from map
      
      const incomingEdges = graph.getIncomingEdges(current);
      const nextIdx = next[currentIdx];
      counter.recordMemoryOp(1); // Read next[currentIdx]
      
      if (recordSteps) {
        steps.push({
          stepNumber: stepNumber++,
          currentVertex: current,
          action: `At vertex ${current}, next[${current}]=${nextIdx}, incoming edges: ${incomingEdges.length}`,
          stateSnapshot: {
            next: [...next],
            visited: [...visited],
            skipped: [...skipped],
          },
        });
      }
      
      // Check if we've traversed all incoming edges
      if (nextIdx >= incomingEdges.length) {
        // No more incoming edges, terminate
        break;
      }
      
      // Get next incoming edge to traverse
      const edge = incomingEdges[nextIdx];
      counter.recordEdgeTraversal(1);
      
      next[currentIdx]++;
      counter.recordMemoryOp(2); // Read and write next[currentIdx]
      
      const prev = edge.from;
      const prevIdx = idToIndex.get(prev)!;
      counter.recordMemoryOp(1); // Read from map
      
      // Check if this is first visit to prev
      if (!visited[prevIdx]) {
        counter.recordMemoryOp(1); // Read visited[prevIdx]
        
        // Mark as visited and store Red edge (spanning tree edge)
        visited[prevIdx] = true;
        B[prevIdx] = edge;
        counter.recordMemoryOp(2); // Write visited and B
        
        if (recordSteps) {
          steps.push({
            stepNumber: stepNumber++,
            currentVertex: current,
            action: `First visit to ${prev}, marking edge (${prev} → ${current}) as RED`,
          });
        }
      } else {
        counter.recordMemoryOp(1); // Read visited[prevIdx]
        
        // Green edge (back edge) - output immediately
        cycle.push({ from: edge.from, to: edge.to, edgeId: edge.id });
        
        if (recordSteps) {
          steps.push({
            stepNumber: stepNumber++,
            currentVertex: current,
            action: `Traversing GREEN edge (${prev} → ${current})`,
            edgeOutput: { from: edge.from, to: edge.to, edgeId: edge.id },
          });
        }
        
        // Mark that we've skipped the Red edge for now
        if (!skipped[currentIdx]) {
          skipped[currentIdx] = true;
          counter.recordMemoryOp(2); // Read and write skipped
        }
      }
      
      // Move to previous vertex
      current = prev;
    }
    
    // Backtrack along Red edges (spanning tree) from current back to start
    while (current !== start) {
      const currentIdx = idToIndex.get(current)!;
      const redEdge = B[currentIdx];
      counter.recordMemoryOp(2); // Read from map and B
      
      if (!redEdge) {
        return {
          success: false,
          cycle: [],
          operations: counter.getStats(),
          executionTimeMs: performance.now() - startTime,
          failureReason: 'Graph is not strongly connected',
          steps: recordSteps ? steps : undefined,
        };
      }
      
      cycle.push({ from: redEdge.from, to: redEdge.to, edgeId: redEdge.id });
      counter.recordEdgeTraversal(1);
      
      if (recordSteps) {
        steps.push({
          stepNumber: stepNumber++,
          currentVertex: current,
          action: `Backtracking RED edge (${redEdge.from} → ${redEdge.to})`,
          edgeOutput: { from: redEdge.from, to: redEdge.to, edgeId: redEdge.id },
        });
      }
      
      current = redEdge.from;
    }
    
    const endTime = performance.now();
    
    return {
      success: true,
      cycle,
      operations: counter.getStats(),
      executionTimeMs: endTime - startTime,
      steps: recordSteps ? steps : undefined,
    };
  } catch (error) {
    return {
      success: false,
      cycle: [],
      operations: counter.getStats(),
      executionTimeMs: performance.now() - startTime,
      failureReason: error instanceof Error ? error.message : 'Unknown error',
      steps: recordSteps ? steps : undefined,
    };
  }
}
