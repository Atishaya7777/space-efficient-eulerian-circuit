// Graph data structures

export interface Edge {
  id: string;
  from: number;
  to: number;
  multiplicity: number; // For multigraphs
}

export interface Vertex {
  id: number;
  label: string;
  x?: number;
  y?: number;
}

export class DirectedGraph {
  vertices: Map<number, Vertex>;
  adjacencyList: Map<number, Edge[]>; // Outgoing edges
  incomingEdges: Map<number, Edge[]>; // Incoming edges
  edges: Edge[];
  isMultigraph: boolean;

  constructor(isMultigraph: boolean = false) {
    this.vertices = new Map();
    this.adjacencyList = new Map();
    this.incomingEdges = new Map();
    this.edges = [];
    this.isMultigraph = isMultigraph;
  }

  addVertex(id: number, label?: string, x?: number, y?: number): void {
    if (!this.vertices.has(id)) {
      this.vertices.set(id, { id, label: label || `v${id}`, x, y });
      this.adjacencyList.set(id, []);
      this.incomingEdges.set(id, []);
    }
  }

  addEdge(from: number, to: number, multiplicity: number = 1): void {
    // Ensure vertices exist
    if (!this.vertices.has(from)) this.addVertex(from);
    if (!this.vertices.has(to)) this.addVertex(to);

    const edgeId = `e${this.edges.length}`;
    const edge: Edge = { id: edgeId, from, to, multiplicity };
    
    this.edges.push(edge);
    this.adjacencyList.get(from)!.push(edge);
    this.incomingEdges.get(to)!.push(edge);
  }

  getOutgoingEdges(vertexId: number): Edge[] {
    return this.adjacencyList.get(vertexId) || [];
  }

  getIncomingEdges(vertexId: number): Edge[] {
    return this.incomingEdges.get(vertexId) || [];
  }

  getOutDegree(vertexId: number): number {
    const edges = this.adjacencyList.get(vertexId) || [];
    return edges.reduce((sum, e) => sum + e.multiplicity, 0);
  }

  getInDegree(vertexId: number): number {
    const edges = this.incomingEdges.get(vertexId) || [];
    return edges.reduce((sum, e) => sum + e.multiplicity, 0);
  }

  getTotalEdges(): number {
    return this.edges.reduce((sum, e) => sum + e.multiplicity, 0);
  }

  clone(): DirectedGraph {
    const cloned = new DirectedGraph(this.isMultigraph);
    
    // Clone vertices
    this.vertices.forEach((vertex) => {
      cloned.addVertex(vertex.id, vertex.label, vertex.x, vertex.y);
    });
    
    // Clone edges
    this.edges.forEach((edge) => {
      cloned.addEdge(edge.from, edge.to, edge.multiplicity);
    });
    
    return cloned;
  }
}
