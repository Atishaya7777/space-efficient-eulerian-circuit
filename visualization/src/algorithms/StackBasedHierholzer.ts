import { DirectedGraph, Edge } from '../core/Graph';
import { OperationCounter, AlgorithmResult, AlgorithmStep } from '../core/OperationCounter';

/**
 * Standard Stack-Based DFS Hierholzer Algorithm
 * Space complexity: O(m lg n) bits (stores O(m) vertices on stack)
 * Time complexity: O(m)
 */
export function stackBasedHierholzer(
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
    
    const start = startVertex ?? Array.from(graph.vertices.keys())[0];
    
    // Clone adjacency lists to track which edges have been used
    const remainingEdges = new Map<number, Edge[]>();
    graph.vertices.forEach((_, vertexId) => {
      remainingEdges.set(vertexId, [...graph.getOutgoingEdges(vertexId)]);
      counter.recordMemoryOp(graph.getOutgoingEdges(vertexId).length); // Allocation
    });
    
    // Stack for DFS
    const stack: number[] = [start];
    counter.recordMemoryOp(1); // Stack allocation
    
    // Path to build the cycle
    const path: Array<{ from: number; to: number; edgeId: string }> = [];
    counter.recordMemoryOp(1); // Path allocation
    
    let stepNumber = 0;
    
    while (stack.length > 0) {
      counter.recordMemoryOp(1); // Read stack length
      
      const current = stack[stack.length - 1];
      counter.recordMemoryOp(1); // Read from stack
      
      const edges = remainingEdges.get(current)!;
      counter.recordMemoryOp(1); // Read from map
      
      if (recordSteps) {
        steps.push({
          stepNumber: stepNumber++,
          currentVertex: current,
          action: `At vertex ${current}, stack size: ${stack.length}, remaining edges: ${edges.length}`,
          stateSnapshot: {
            stack: [...stack],
            remainingEdges: new Map(remainingEdges),
          },
        });
      }
      
      if (edges.length === 0) {
        // No more outgoing edges, backtrack
        stack.pop();
        counter.recordMemoryOp(1); // Pop from stack
        
        if (path.length > 0) {
          const edge = path[path.length - 1];
          counter.recordMemoryOp(1); // Read from path
          
          if (edge.to === current) {
            // Add edge to cycle (in reverse order)
            cycle.unshift(edge);
            path.pop();
            counter.recordMemoryOp(2); // Unshift and pop operations
            
            if (recordSteps) {
              steps.push({
                stepNumber: stepNumber++,
                currentVertex: current,
                action: `Backtracking, adding edge (${edge.from} → ${edge.to}) to cycle`,
                edgeOutput: edge,
              });
            }
          }
        }
      } else {
        // Take next available edge
        const edge = edges.pop()!;
        counter.recordMemoryOp(1); // Pop from edges
        counter.recordEdgeTraversal(1);
        
        path.push({ from: edge.from, to: edge.to, edgeId: edge.id });
        stack.push(edge.to);
        counter.recordMemoryOp(2); // Push to path and stack
        
        if (recordSteps) {
          steps.push({
            stepNumber: stepNumber++,
            currentVertex: current,
            action: `Traversing edge (${edge.from} → ${edge.to})`,
          });
        }
      }
    }
    
    const endTime = performance.now();
    
    return {
      success: cycle.length > 0,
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