import { useState } from 'react';

const C = {
    card: '#161922',
    cardBorder: '#252a36',
    text: '#c8cdd8',
    textDim: '#606878',
    accent: '#7c6cff',
    red: '#ff6b6b',
    green: '#4ade6e',
};

interface Edge {
    from: number;
    to: number;
    weight?: number;
}

interface GraphEditorProps {
    isMultigraph: boolean;
    initialGraph: any;
    onGraphChange: (graph: any) => void;
}

export default function GraphEditor({ isMultigraph, initialGraph: _initialGraph, onGraphChange }: GraphEditorProps) {
    const [vertices, setVertices] = useState<number[]>([]);
    const [edges, setEdges] = useState<Edge[]>([]);
    const [inputVertex, setInputVertex] = useState('');
    const [inputFrom, setInputFrom] = useState('');
    const [inputTo, setInputTo] = useState('');
    const [inputWeight, setInputWeight] = useState('1');

    const addVertex = () => {
        const v = parseInt(inputVertex);
        if (!isNaN(v) && !vertices.includes(v)) {
            const newVerts = [...vertices, v].sort((a, b) => a - b);
            setVertices(newVerts);
            setInputVertex('');
            notifyChange(newVerts, edges);
        }
    };

    const addEdge = () => {
        const from = parseInt(inputFrom);
        const to = parseInt(inputTo);
        const weight = isMultigraph ? parseInt(inputWeight) || 1 : 1;

        if (!isNaN(from) && !isNaN(to) && vertices.includes(from) && vertices.includes(to) && weight > 0) {
            const newEdges = [...edges, { from, to, weight }];
            setEdges(newEdges);
            setInputFrom('');
            setInputTo('');
            setInputWeight('1');
            notifyChange(vertices, newEdges);
        }
    };

    const removeEdge = (idx: number) => {
        const newEdges = edges.filter((_, i) => i !== idx);
        setEdges(newEdges);
        notifyChange(vertices, newEdges);
    };

    const removeVertex = (v: number) => {
        const newVerts = vertices.filter((x) => x !== v);
        const newEdges = edges.filter((e) => e.from !== v && e.to !== v);
        setVertices(newVerts);
        setEdges(newEdges);
        notifyChange(newVerts, newEdges);
    };

    const clear = () => {
        setVertices([]);
        setEdges([]);
        notifyChange([], []);
    };

    const notifyChange = (verts: number[], edgs: Edge[]) => {
        onGraphChange({ vertices: verts, edges: edgs });
    };

    return (
        <div style={{ background: C.card, border: `1px solid ${C.cardBorder}`, borderRadius: 10, padding: 16 }}>
            <div style={{ fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>
                Manual Graph Editor
            </div>

            {/* Add Vertex */}
            <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, color: C.textDim, display: 'block', marginBottom: 4 }}>Add Vertex</label>
                <div style={{ display: 'flex', gap: 6 }}>
                    <input
                        type="number"
                        value={inputVertex}
                        onChange={(e) => setInputVertex(e.target.value)}
                        placeholder="Vertex ID"
                        style={{
                            flex: 1,
                            padding: '6px 8px',
                            background: '#0f1117',
                            border: `1px solid ${C.cardBorder}`,
                            borderRadius: 4,
                            color: C.text,
                            fontSize: 12,
                        }}
                    />
                    <button
                        onClick={addVertex}
                        style={{
                            padding: '6px 12px',
                            background: C.accent,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 4,
                            cursor: 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                        }}
                    >
                        Add
                    </button>
                </div>
            </div>

            {/* Vertices List */}
            {vertices.length > 0 && (
                <div style={{ marginBottom: 12, padding: '8px', background: '#0f1117', borderRadius: 4, minHeight: 24 }}>
                    <div style={{ fontSize: 10, color: C.textDim, marginBottom: 4 }}>Vertices: {vertices.length}</div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {vertices.map((v) => (
                            <button
                                key={v}
                                onClick={() => removeVertex(v)}
                                style={{
                                    padding: '2px 8px',
                                    background: C.accent,
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: 3,
                                    fontSize: 11,
                                    cursor: 'pointer',
                                }}
                            >
                                {v} ✕
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Add Edge */}
            <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, color: C.textDim, display: 'block', marginBottom: 4 }}>Add Edge</label>
                <div style={{ display: 'grid', gridTemplateColumns: isMultigraph ? '1fr 1fr 1fr auto' : '1fr 1fr auto', gap: 6 }}>
                    <input
                        type="number"
                        value={inputFrom}
                        onChange={(e) => setInputFrom(e.target.value)}
                        placeholder="From"
                        style={{
                            padding: '6px 8px',
                            background: '#0f1117',
                            border: `1px solid ${C.cardBorder}`,
                            borderRadius: 4,
                            color: C.text,
                            fontSize: 12,
                        }}
                    />
                    <input
                        type="number"
                        value={inputTo}
                        onChange={(e) => setInputTo(e.target.value)}
                        placeholder="To"
                        style={{
                            padding: '6px 8px',
                            background: '#0f1117',
                            border: `1px solid ${C.cardBorder}`,
                            borderRadius: 4,
                            color: C.text,
                            fontSize: 12,
                        }}
                    />
                    {isMultigraph && (
                        <input
                            type="number"
                            value={inputWeight}
                            onChange={(e) => setInputWeight(e.target.value)}
                            placeholder="Weight"
                            min="1"
                            style={{
                                padding: '6px 8px',
                                background: '#0f1117',
                                border: `1px solid ${C.cardBorder}`,
                                borderRadius: 4,
                                color: C.text,
                                fontSize: 12,
                            }}
                        />
                    )}
                    <button
                        onClick={addEdge}
                        style={{
                            padding: '6px 12px',
                            background: C.accent,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 4,
                            cursor: 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                        }}
                    >
                        Add
                    </button>
                </div>
            </div>

            {/* Edges List */}
            {edges.length > 0 && (
                <div style={{ marginBottom: 12, padding: '8px', background: '#0f1117', borderRadius: 4, maxHeight: 150, overflowY: 'auto' }}>
                    <div style={{ fontSize: 10, color: C.textDim, marginBottom: 4 }}>Edges: {edges.length}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {edges.map((e, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, padding: '4px 6px', background: '#EDE6F0', borderRadius: 3 }}>
                                <span style={{ color: C.text }}>
                                    {e.from} → {e.to} {isMultigraph && e.weight! > 1 ? `(×${e.weight})` : ''}
                                </span>
                                <button
                                    onClick={() => removeEdge(i)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: C.red,
                                        cursor: 'pointer',
                                        fontSize: 11,
                                        fontWeight: 600,
                                    }}
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Clear Button */}
            {(vertices.length > 0 || edges.length > 0) && (
                <button
                    onClick={clear}
                    style={{
                        width: '100%',
                        padding: '6px',
                        background: C.red,
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                    }}
                >
                    Clear Graph
                </button>
            )}
        </div>
    );
}
