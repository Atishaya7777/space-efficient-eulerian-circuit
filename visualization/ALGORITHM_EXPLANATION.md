# Algorithm Explanation & Paper Summary

## Overview

This document explains how the Space-Efficient Hierholzer algorithm works, the main claims of the paper, and how it differs from standard implementations.

---

## Paper Summary: Space-Efficient Hierholzer Algorithm

### Problem
Computing an **Eulerian cycle** in a directed graph—a closed walk that traverses every edge exactly once and returns to the starting vertex.

### Key Challenges Addressed
1. **Space inefficiency of standard implementations**: Traditional Hierholzer variants use O(m lg n) bits
2. **Stack management overhead**: Standard DFS approaches maintain large stacks
3. **Output reversal**: Many implementations produce the cycle in reverse order
4. **Graph modification**: Some approaches modify the input graph structure

---

## Algorithm Details

### Space-Efficient Hierholzer (from paper)

#### Data Structures
```
next[1..n]    : counter per vertex (how many incoming edges traversed)
visited[1..n] : bit vector (first-time visit marker)
skipped[1..n] : bit vector (whether we've used non-Red edges)
B[1..n]       : predecessor array (stores Red edges forming spanning tree)
```

#### Edge Coloring Scheme (Conceptual)
- **Black edges**: Untraversed edges
- **Red edges**: First incoming edge to each vertex (forms spanning tree rooted at start)
- **Green edges**: Back edges (non-tree incoming edges)
- **Dashed edges**: Edges output to the Eulerian cycle

#### Algorithm Pseudocode
```
1. Initialize: start at vertex s
2. While not done:
   a. Get next incoming edge to current vertex
   b. If this is first visit to predecessor vertex:
      - Mark edge as RED (spanning tree edge)
      - Mark predecessor as visited
   c. Else:
      - Mark edge as GREEN (back edge)
      - Output edge to cycle immediately
      - Mark that we've skipped the Red edge
   d. Move to predecessor vertex
3. Backtrack along Red edges to complete cycle
```

#### Key Insight
The algorithm observes that the **order of adding detour cycles doesn't matter** for correctness—only the constraint that original cycle edges are backtracked last. This allows using simple counters instead of stacks.

---

## Main Claims of the Paper

### 1. Space Complexity: O(n lg m) bits
- **Proof sketch**: 
  - `next[]` array: n entries × lg m bits each = O(n lg m)
  - `visited[]` and `skipped[]`: n bits each = O(n)
  - `B[]` array: n entries × lg n bits each = O(n lg n)
  - Total dominated by O(n lg m)
- **Improvement over O(m lg n)**: Significant when m >> n (dense graphs)

### 2. Time Complexity: O(m) (Optimal)
- **Proof sketch**:
  - Initialization: O(n)
  - Main loop: Each edge traversed exactly twice (once forward, once back) = O(m)
  - Each iteration: O(1) operations
  - Total: O(n + m) = O(m) for Eulerian graphs

### 3. Streaming Output
- Produces edges in **correct order** without needing to store entire cycle
- Outputs to **write-only stream** incrementally
- No reversal step required (unlike stack-based approaches)

### 4. Read-Only Input
- Treats input graph as **immutable**
- No edge deletion or graph modification
- Suitable for environments where input cannot be modified

### 5. Dense Graph Advantage
When m = Θ(n²) (dense graph):
- Space-efficient: O(n lg n²) = O(n lg n)
- Standard: O(n² lg n)
- **Improvement: Θ(n) factor**

---

## Comparison with Standard Implementations

### Stack-Based DFS Hierholzer (Standard)

#### How it works:
1. Start at any vertex
2. DFS: follow edges, push vertices to stack
3. When stuck (no outgoing edges), backtrack
4. Add edges to cycle (in reverse)
5. Reverse final cycle

#### Space complexity:
- Stack: O(m) vertices in worst case
- Each vertex ID: lg n bits
- Total: **O(m lg n) bits**

#### Why it uses more space:
- Stores entire path on stack
- May contain O(m) vertices for long paths
- Example: Long chain graph requires stack of size m

---

### NetworkX-Style Implementation

#### How it works:
1. Create mutable copy of graph
2. DFS with edge marking (delete or mark used edges)
3. Build circuit by repeatedly finding sub-cycles
4. Reverse to get correct order

#### Space complexity:
- Graph copy: O(m) edges
- Each edge: lg n bits for vertex IDs
- Edge marking: additional O(m) bits
- Total: **O(m lg n) bits**

#### Why it uses more space:
- Maintains full edge list with marks
- Proportional to number of edges, not vertices

---

## Space-Efficient vs. Standard: Key Differences

| Aspect | Standard (Stack/DFS) | Space-Efficient |
|--------|---------------------|-----------------|
| **Primary data structure** | Stack of vertices | Per-vertex counters |
| **Stack size** | O(m) entries | No stack (0 entries) |
| **Edge tracking** | Mark/delete edges | Counter-based traversal |
| **Output order** | Reverse, needs flip | Correct order directly |
| **Graph modification** | Often yes | No (read-only) |
| **Space (bits)** | O(m lg n) | O(n lg m) |
| **Best case** | Sparse graphs (m ≈ n) | Dense graphs (m >> n) |
| **Worst case** | Dense graphs | Sparse graphs |

---

## When Space-Efficient Algorithm Excels

### Dense Graphs
- When m = Θ(n²)
- Space savings: O(n lg n) vs O(n² lg n)
- Example: Complete directed graph on n vertices

### Multigraphs with High Multiplicity
- Multiple edges between same vertex pairs
- m can be much larger than n²
- Space-efficient: O(n lg m)
- Standard: O(m lg n)

### Example Calculation
Graph with n=100 vertices, m=5000 edges:
- Space-efficient: 100 × lg(5000) ≈ 100 × 13 = 1,300 bits
- Standard: 5000 × lg(100) ≈ 5000 × 7 = 35,000 bits
- **Improvement: ~27× less space**

---

## How It Works: Step-by-Step Example

Consider a simple graph:
```
    0 → 1 → 2
    ↑       ↓
    └───────┘
```

### Execution Trace

**Step 1**: Start at vertex 0
- `visited[0] = true`
- Current = 0

**Step 2**: Follow incoming edge from 2→0
- First visit to 2? No
- Mark (2→0) as GREEN
- Output: (2→0)
- Current = 2

**Step 3**: Follow incoming edge from 1→2
- First visit to 1? Yes
- Mark (1→2) as RED, store in B[1]
- Current = 1

**Step 4**: Follow incoming edge from 0→1
- First visit to 0? No (already visited)
- Mark (0→1) as GREEN
- Output: (0→1)
- Current = 0

**Step 5**: No more incoming edges, backtrack
- Follow RED edge from B[1]: (1→2)
- Output: (1→2)

**Final Cycle**: (2→0) → (0→1) → (1→2) ✓

---

## Theoretical Foundations

### Correctness Proof (from paper)

**Lemma 1** (Needle Vertex Invariant):
At any point during execution, exactly one "needle vertex" exists where:
- out-degree(untraversed) - in-degree(untraversed) = 1 (or 0 if current vertex)

**Lemma 2** (Backtracking Location):
Backtracking only occurs from the current needle vertex.

**Theorem 1** (Correctness):
The algorithm outputs a valid Eulerian cycle visiting every edge exactly once.

**Theorem 2** (Time Complexity):
Time complexity is O(n + m) = O(m).

**Theorem 3** (Space Complexity):
Space complexity is O(n lg m) bits.

---

## Implementation Considerations

### Word-RAM Model
- Memory operations counted: array reads/writes + allocations
- Each operation on word of Θ(lg n) bits
- Provides realistic measure of space usage

### Edge Traversal Optimization
- Incoming edge iteration requires O(1) time per edge
- Vertex ID mapping for array indexing
- No dynamic memory allocation in main loop

### Practical Performance
- JavaScript implementation may not show full theoretical advantage
- Modern JavaScript engines optimize both approaches
- Empirical testing still valuable for understanding behavior

---

## Further Reading

For detailed proofs and additional analysis, see the original paper:
- **arXiv**: 2508.05251
- **Title**: "Space-Efficient Hierholzer Algorithm"

The correctness proof uses:
- Potential function arguments
- Cost function analysis  
- Needle vertex invariant maintenance
- Edge coloring state transitions
