import { DirectedGraph, Edge } from '../core/Graph';
import { OperationCounter, AlgorithmResult, AlgorithmStep } from '../core/OperationCounter';

/**
 * NetworkX-Style Hierholzer Algorithm
 * Space complexity: O(m lg n) bits (copies graph + marks edges)
 * Time complexity: O(m)
 */
export function networkXStyleHierholzer(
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
    
    // Create a copy of the graph with edge marking
    const edgeUsed = new Set<string>();
    counter.recordMemoryOp(1); // Set allocation
    
    // Build edge lookup for faster access
    const edgeMap = new Map<string, Edge>();
    graph.edges.forEach(edge => {
      edgeMap.set(edge.id, edge);
      counter.recordMemoryOp(1); // Map entry
    });
    
    // DFS to find circuit
    const circuit: Array<{ from: number; to: number; edgeId: string }> = [];
    const stack: number[] = [start];
    counter.recordMemoryOp(2); // Allocations
    
    let stepNumber = 0;
    let current = start;
    
    while (stack.length > 0) {
      counter.recordMemoryOp(1); // Read stack length
      
      const outEdges = graph.getOutgoingEdges(current);
      let foundEdge = false;
      
      if (recordSteps) {
        steps.push({
          stepNumber: stepNumber++,
          currentVertex: current,
          action: `At vertex ${current}, stack size: ${stack.length}, checking ${outEdges.length} edges`,
          stateSnapshot: {
            stack: [...stack],
            usedEdges: new Set(edgeUsed),
          },
        });
      }
      
      // Find an unused outgoing edge
      for (const edge of outEdges) {
        counter.recordMemoryOp(1); // Read from edgeUsed set
        
        if (!edgeUsed.has(edge.id)) {
          // Mark edge as used
          edgeUsed.add(edge.id);
          counter.recordMemoryOp(1); // Write to set
          counter.recordEdgeTraversal(1);
          
          stack.push(current);
          counter.recordMemoryOp(1); // Push to stack
          
          current = edge.to;
          foundEdge = true;
          
          if (recordSteps) {
            steps.push({
              stepNumber: stepNumber++,
              currentVertex: current,
              action: `Traversing edge (${edge.from} → ${edge.to})`,
            });
          }
          
          break;
        }
      }
      
      if (!foundEdge) {
        // No unused edges, add current vertex to circuit and backtrack
        if (stack.length > 0) {
          const prev = stack.pop()!;
          counter.recordMemoryOp(1); // Pop from stack
          
          // Find the edge from prev to current
          const edgesToCurrent = graph.getOutgoingEdges(prev).filter(e => e.to === current);
          for (const edge of edgesToCurrent) {
            if (edgeUsed.has(edge.id)) {
              circuit.push({ from: edge.from, to: edge.to, edgeId: edge.id });
              counter.recordMemoryOp(1); // Push to circuit
              
              if (recordSteps) {
                steps.push({
                  stepNumber: stepNumber++,
                  currentVertex: current,
                  action: `Backtracking, adding edge (${edge.from} → ${edge.to}) to circuit`,
                  edgeOutput: { from: edge.from, to: edge.to, edgeId: edge.id },
                });
              }
              
              break;
            }
          }
          
          current = prev;
        }
      }
    }
    
    // Reverse the circuit to get the correct order
    cycle.push(...circuit.reverse());
    counter.recordMemoryOp(circuit.length); // Reverse operation
    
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
