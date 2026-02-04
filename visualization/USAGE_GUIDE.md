# Quick Start Guide

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

The app will open at `http://localhost:3000` (or another port if 3000 is in use).

---

## Using the Visualizer

### Creating Graphs

#### Option 1: Manual Graph Creation
1. **Add Vertices**:
   - Enter vertex ID (e.g., 0, 1, 2, ...)
   - Click "Add Vertex"

2. **Add Edges**:
   - Enter "From" vertex ID
   - Enter "To" vertex ID
   - If in multigraph mode, set multiplicity
   - Click "Add Edge"

3. **Multigraph Mode**:
   - Toggle "Multigraph Mode" checkbox
   - Allows multiple edges between same vertices
   - Set multiplicity for each edge

#### Option 2: Random Graph Generator
1. Configure parameters:
   - Number of vertices (2-50)
   - Edge density (0-1)
   - Max multiplicity (for multigraphs)
   - Check "Ensure Eulerian" for valid graphs

2. Click "Generate Random Graph"

#### Option 3: Test Cases
Select from pre-built test cases organized by category:
- **Sparse**: Simple cycles, low edge density
- **Dense**: High edge density graphs
- **Multigraph**: Varying edge multiplicities
- **Adversarial**: Worst-case scenarios

---

## Running Algorithms

1. **Ensure Graph is Ready**:
   - Check vertex/edge counts in Graph Editor
   - Graph must have at least 1 vertex

2. **Click "Run All Algorithms"**:
   - All three algorithms execute simultaneously
   - Results appear in Benchmark Dashboard

3. **If Graph is Non-Eulerian**:
   - Diagnostic Panel appears showing violations
   - Algorithms run anyway to demonstrate failure behavior

---

## Understanding Results

### Benchmark Dashboard

Shows comparative analysis across three algorithms:

**Metrics Displayed**:
- **Memory Ops**: Total word-RAM memory operations
- **Edge Traversals**: Number of edges processed
- **Time (ms)**: Execution time in milliseconds
- **Efficiency**: Compared to theoretical O(n lg m)

**Charts**:
- Bar charts comparing memory operations
- Execution time comparison
- Visual indicators of which algorithm performed better

**Key Insights Section**:
- Automatic analysis of results
- Identifies which algorithm excels for your graph type
- Compares actual vs. theoretical complexity

### Statistics Mode
For large graphs (>100 edges):
- Visualization automatically disabled
- Shows statistics and metrics only
- Maintains performance for analysis

---

## Streaming Output

### Viewing Incremental Output

1. **Select Algorithm**:
   - Click algorithm button (Space-Efficient, Stack-Based, or NetworkX)

2. **Playback Controls**:
   - **Play/Pause**: Start/stop animation
   - **Reset**: Return to beginning
   - **Speed**: Choose step-by-step, normal, or fast

3. **Watch Output Stream**:
   - Edges appear incrementally
   - Current edge highlighted
   - Shows write-only stream simulation

### Understanding the Animation
- Each edge appears in order produced by algorithm
- Demonstrates streaming capability
- Space-efficient produces correct order without reversal

---

## Diagnostic Panel

Appears when graph is non-Eulerian. Shows:

### Degree Violations Table
- Lists vertices where in-degree ≠ out-degree
- Shows actual vs. required values
- Highlights difference

### Connectivity Issues
- Identifies if graph is not strongly connected
- Lists weakly connected components
- Shows which vertices are isolated

### Why It Still Runs
- Algorithms execute anyway
- Demonstrates failure behavior
- Educational: see where algorithms break

---

## Graph Visualization

### Features
- **Force-directed layout**: Vertices arrange automatically
- **Draggable vertices**: Click and drag to reposition
- **Color coding**:
  - White vertices: Regular
  - Purple vertex: Current vertex (during execution)
  - Blue highlights: Algorithm-specific state

### Edge Display
**For multiplicity ≤ 7**:
- Shows explicit parallel edges
- Each edge drawn separately
- Visible spacing between parallel edges

**For multiplicity > 7**:
- Shows single edge with count label
- Example: "×15" indicates 15 parallel edges
- Reduces visual clutter

### Legend
- Unvisited edges (gray)
- In progress (orange)
- Green edges (back edges)
- Red edges (tree edges)
- Current vertex (purple)

---

## Example Workflows

### Workflow 1: Testing Dense Graph Claim
1. Create dense graph: 10 vertices, 0.8 density
2. Ensure Eulerian is checked
3. Generate random graph
4. Run all algorithms
5. Compare memory operations in benchmark
6. Observe: Space-efficient should use less memory

### Workflow 2: Multigraph with High Multiplicity
1. Enable Multigraph Mode
2. Load test case: "High Multiplicity Cycle"
3. Run all algorithms
4. Watch streaming output
5. Note: Edge count is high, vertex count is low
6. Verify space-efficient advantage

### Workflow 3: Failure Analysis
1. Create simple graph: 3 vertices
2. Add edges: 0→1, 1→2 (no return to 0)
3. Run algorithms
4. Review diagnostic panel
5. See degree violations
6. Understand why Eulerian cycle impossible

### Workflow 4: Streaming Demonstration
1. Load test case: "Two Interlocked Cycles"
2. Run algorithms
3. Select Space-Efficient in streaming output
4. Set speed to "Step"
5. Watch edge-by-edge production
6. Observe correct order without reversal

---

## Tips & Best Practices

### For Best Visualization
- Start with small graphs (5-10 vertices)
- Use test cases to understand patterns
- Drag vertices to improve layout

### For Benchmarking
- Test multiple graph sizes
- Compare sparse vs. dense graphs
- Check scaling behavior (n vs. memory ops)

### For Understanding Algorithms
- Watch streaming output step-by-step
- Compare edge order across algorithms
- Review diagnostic panel for failures

### Graph Creation Tips
- Start simple: create a cycle first
- For Eulerian graphs: ensure in-degree = out-degree
- Use test cases as templates

---

## Troubleshooting

### "Graph Validation Failed"
- Check diagnostic panel for specific issues
- Ensure in-degree = out-degree for all vertices
- Verify graph is strongly connected

### Visualization Not Showing
- Check if Statistics Mode is enabled (>100 edges)
- Ensure graph has vertices
- Try refreshing page

### Slow Performance
- Large graphs (>100 edges) trigger Statistics Mode
- Reduce graph size for visualization
- Use benchmarking for large graphs

---

## Keyboard Shortcuts
- Browser zoom: Ctrl/Cmd + (+/-)
- Refresh: Ctrl/Cmd + R
- Clear graph: Use "Clear Graph" button

---

## Understanding Metrics

### Memory Operations (Word-RAM)
- Combines array reads, writes, allocations
- Proxy for space complexity
- Lower is better

### Edge Traversals
- Number of edges processed
- Should equal total edges for success
- Higher means more work done

### Execution Time
- Measured in milliseconds
- JavaScript performance may vary
- Relative comparison more important than absolute

### Efficiency Ratio
- Actual memory ops / Theoretical O(n lg m)
- Close to 1.0 is optimal
- <2.0 is efficient

---

## Advanced Usage

### Custom Test Cases
1. Create graph manually
2. Save configuration (note vertices/edges)
3. Recreate for testing
4. Compare against other configurations

### Comparing Graph Types
1. Create sparse graph (density 0.2)
2. Run and note results
3. Clear graph
4. Create dense graph (density 0.8, same vertices)
5. Run and compare benchmarks

### Empirical Validation
1. Load test case from each category
2. Run all algorithms
3. Export results (screenshot/notes)
4. Analyze trends across categories

---

## Next Steps

After using the visualizer:
1. Read ALGORITHM_EXPLANATION.md for theory
2. Check README.md for implementation details
3. Review source code in src/ directory
4. Experiment with custom graphs
5. Test paper's claims empirically
