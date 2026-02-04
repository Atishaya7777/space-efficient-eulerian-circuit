// Word-RAM operation counter for empirical analysis

export class OperationCounter {
  memoryOps: number = 0; // Array reads/writes + allocations
  edgeTraversals: number = 0;
  
  reset(): void {
    this.memoryOps = 0;
    this.edgeTraversals = 0;
  }
  
  recordMemoryOp(count: number = 1): void {
    this.memoryOps += count;
  }
  
  recordEdgeTraversal(count: number = 1): void {
    this.edgeTraversals += count;
  }
  
  getStats() {
    return {
      memoryOps: this.memoryOps,
      edgeTraversals: this.edgeTraversals,
    };
  }
}

export interface AlgorithmResult {
  success: boolean;
  cycle: Array<{ from: number; to: number; edgeId: string }>;
  operations: {
    memoryOps: number;
    edgeTraversals: number;
  };
  executionTimeMs: number;
  failureReason?: string;
  steps?: AlgorithmStep[];
}

export interface AlgorithmStep {
  stepNumber: number;
  currentVertex: number;
  action: string;
  stateSnapshot?: any;
  edgeOutput?: { from: number; to: number; edgeId: string };
}
