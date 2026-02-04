# Space-Efficient Eulerian Cycle Visualizer

An interactive web application implementing and comparing the Space-Efficient Hierholzer algorithm from the paper ["Space-Efficient Hierholzer Algorithm"](https://arxiv.org/pdf/2508.05251) with standard implementations.

## Overview

This visualizer allows you to empirically test the claims from the paper by:
- Running three different Eulerian cycle algorithms side-by-side
- Comparing word-RAM operation counts (memory operations and edge traversals)
- Visualizing the streaming output capability of the space-efficient algorithm
- Testing on both simple graphs and multigraphs
- Analyzing performance on various graph types (sparse, dense, high-multiplicity)

## Algorithm Implementations

### 1. Space-Efficient Hierholzer (from paper)
- **Space Complexity:** O(n lg m) bits
- **Time Complexity:** O(m)
- **Key Features:**
  - Uses counters instead of stacks
  - Produces output in correct order without reversal
  - Treats input graph as read-only
  - Particularly efficient for dense graphs and multigraphs

### 2. Stack-Based DFS Hierholzer
- **Space Complexity:** O(m lg n) bits
- **Time Complexity:** O(m)
- **Standard implementation using DFS with explicit stack**

### 3. NetworkX-Style Hierholzer
- **Space Complexity:** O(m lg n) bits  
- **Time Complexity:** O(m)
- **Uses edge marking and graph copying**

## Main Claims from the Paper

1. **Space Efficiency:** Achieves O(n lg m) space instead of O(m lg n), which is significant when m >> n
2. **Streaming Output:** Produces Eulerian cycle incrementally in correct order
3. **Linear Time:** Maintains optimal O(m) time complexity
4. **Read-Only Input:** Doesn't modify input graph structure
5. **Dense Graph Advantage:** Space savings most pronounced for dense graphs or multigraphs

## How It Differs from Standard Implementations

| Aspect | Standard (Stack/DFS) | Space-Efficient |
|--------|---------------------|-----------------|
| **Stack usage** | O(m)-size stack | No stack, uses counters |
| **Edge marking** | Marks/removes edges | No explicit marking |
| **Output order** | Reverse, must flip | Correct order directly |
| **Space complexity** | O(m lg n) bits | O(n lg m) bits |
| **Best for** | Sparse graphs | Dense graphs, multigraphs |

## Features

- **Graph Editor:** Create custom directed graphs with vertex/edge addition
- **Multigraph Mode:** Toggle between simple graphs and multigraphs
- **Smart Visualization:** 
  - Shows explicit parallel edges for multiplicity ≤ 7
  - Shows multiplicity counts for > 7
- **Random Graph Generator:** Create random graphs with configurable parameters
- **Test Case Library:** Curated examples organized by category:
  - Sparse graphs
  - Dense graphs
  - Multigraphs
  - Adversarial cases
- **Live Streaming Animation:** Watch algorithms produce output incrementally
- **Configurable Playback:** Step-by-step, normal, or fast animation speeds
- **Benchmarking Dashboard:** Compare operation counts, execution time, and efficiency
- **Diagnostic Panel:** Shows why non-Eulerian graphs fail
- **Statistics Mode:** For large graphs (>100 edges), shows metrics without visualization

## Installation

```bash
npm install
```

## Running the Application

```bash
npm run dev
```

The application will open at `http://localhost:3000`

## How to Use

1. **Create a Graph:**
   - Use the Graph Editor to manually add vertices and edges
   - OR select a test case from the categorized library
   - OR generate a random graph with custom parameters

2. **Configure:**
   - Toggle Multigraph Mode if needed
   - Ensure graph has vertices and edges

3. **Run Algorithms:**
   - Click "Run All Algorithms" button
   - All three algorithms execute simultaneously

4. **Analyze Results:**
   - View benchmark comparison showing memory ops, edge traversals, and execution time
   - See how actual performance compares to theoretical O(n lg m) bound
   - Check insights about which algorithm performs better for your graph type

5. **Watch Streaming Output:**
   - Select an algorithm from the streaming output panel
   - Use playback controls to animate the incremental edge output
   - Adjust speed (step/normal/fast) to your preference

6. **Review Diagnostics:**
   - If graph is non-Eulerian, diagnostic panel shows:
     - Vertices with degree violations
     - Weakly connected components
   - Algorithms run anyway to show failure behavior

## Word-RAM Model

The benchmarking uses the word-RAM model where:
- **Memory Operations:** Combined count of array reads, writes, and allocations
- **Edge Traversals:** Count of edges processed during algorithm execution
- These serve as proxy metrics for space complexity analysis

## Technologies Used

- **React** + **TypeScript** for UI framework
- **Vite** for build tooling  
- **D3.js** for graph visualization
- Custom force-directed layout with drag-and-drop

## Color Palette

The UI uses a carefully designed color palette with primary, secondary, tertiary, background, and text color scales for a cohesive visual experience.

## References

Based on the paper:
- **Title:** Space-Efficient Hierholzer Algorithm
- **arXiv:** 2508.05251
- **Authors:** [From the paper]

## License

MIT
