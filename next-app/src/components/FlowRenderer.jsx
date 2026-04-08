import React, { useMemo, useCallback, useRef } from 'react';
import { 
  ReactFlow, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState, 
  MarkerType,
  Panel,
  getNodesBounds,
  getViewportForBounds,
  BaseEdge,
  getBezierPath,
  EdgeLabelRenderer,
  Handle,
  Position,
} from '@xyflow/react';
import dagre from 'dagre';
import { toPng } from 'html-to-image';
import '@xyflow/react/dist/style.css';
import { Download, Share2, Sparkles, Layout } from 'lucide-react';

const getLayoutedElements = (nodes, edges, direction = 'TB') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  const nodeWidth = 260; // Slightly wider for handles
  const nodeHeight = 80;
  dagreGraph.setGraph({ rankdir: direction, nodesep: 150, ranksep: 200 });
  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });
  dagre.layout(dagreGraph);
  return {
    nodes: nodes.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - nodeWidth / 2,
          y: nodeWithPosition.y - nodeHeight / 2,
        },
      };
    }),
    edges,
  };
};

const GlowEdge = ({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, label }) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition,
  });

  return (
    <>
      <BaseEdge 
        path={edgePath} 
        style={{ 
          stroke: '#06b6d4', 
          strokeWidth: 4, 
          filter: 'drop-shadow(0 0 8px #06b6d4)',
          opacity: 0.8
        }} 
      />
      <BaseEdge 
        path={edgePath} 
        style={{ 
          stroke: '#ffffff', 
          strokeWidth: 1.5,
          opacity: 0.5
        }} 
      />
      {label && (
        <EdgeLabelRenderer>
          <div style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              background: '#0d0f14',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '0.75rem',
              fontWeight: 800,
              color: '#06b6d4',
              border: '1px solid #06b6d4',
              boxShadow: '0 0 15px rgba(6, 182, 212, 0.2)',
              pointerEvents: 'none',
              zIndex: 1000,
              textTransform: 'uppercase'
            }}>
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

const CustomNode = ({ data, selected }) => {
  const isCore = data.type === 'core';
  return (
    <div style={{ 
      borderRadius: '20px', 
      background: isCore ? 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)' : 'rgba(15, 23, 42, 0.8)', 
      backdropFilter: 'blur(20px)',
      border: `2px solid ${selected ? '#06b6d4' : (isCore ? '#8b5cf6' : 'rgba(255,255,255,0.1)')}`,
      color: 'white',
      minWidth: '240px',
      textAlign: 'center',
      boxShadow: selected ? '0 0 40px rgba(6, 182, 212, 0.4)' : '0 10px 40px rgba(0,0,0,0.5)',
      transition: 'all 0.4s ease',
      position: 'relative',
      overflow: 'visible' // Allow handles to show
    }}>
      <Handle type="target" position={Position.Top} style={{ background: '#06b6d4', width: '12px', height: '12px', border: '2px solid #0d0f14', top: '-6px' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: '20px', overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
          background: 'linear-gradient(90deg, transparent, #8b5cf6, #06b6d4, transparent)',
          animation: 'magic-shimmer 3s infinite linear'
        }} />
      </div>
      <div style={{ padding: '24px' }}>
        <div style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.01em', marginBottom: '4px' }}>{data.label}</div>
        <div style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.2em' }}>{isCore ? 'Central Concept' : 'Supporting Detail'}</div>
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: '#8b5cf6', width: '12px', height: '12px', border: '2px solid #0d0f14', bottom: '-6px' }} />
    </div>
  );
};

const nodeTypes = { custom: CustomNode };
const edgeTypes = { glow: GlowEdge };

const FlowRenderer = ({ data }) => {
  const reactFlowWrapper = useRef(null);
  const [selectedNodeData, setSelectedNodeData] = React.useState(null);
  
  const initialElements = useMemo(() => {
    if (!data?.nodes) return { nodes: [], edges: [] };
    const nodes = data.nodes.map(n => ({
      id: n.id,
      type: 'custom',
      data: { label: n.label, details: n.details, type: n.type },
      position: { x: 0, y: 0 }
    }));
    const edges = (data.edges || []).map((e, index) => ({
      id: `e${index}`,
      source: e.source,
      target: e.target,
      label: e.label,
      type: 'glow',
    }));
    return getLayoutedElements(nodes, edges);
  }, [data]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialElements.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialElements.edges);

  React.useEffect(() => {
    setNodes(initialElements.nodes);
    setEdges(initialElements.edges);
  }, [initialElements, setNodes, setEdges]);

  const onNodeClick = useCallback((_, node) => setSelectedNodeData(node.data), []);
  const onPaneClick = useCallback(() => setSelectedNodeData(null), []);

  const onDownload = () => {
    if (!reactFlowWrapper.current) return;
    const nodesBounds = getNodesBounds(nodes);
    const transform = getViewportForBounds(nodesBounds, 1600, 1000, 0.1, 2);
    toPng(document.querySelector('.react-flow__viewport'), {
      backgroundColor: '#0d0f14', width: 1600, height: 1000,
      style: { width: 1600, height: 1000, transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` },
    }).then((url) => {
      const a = document.createElement('a');
      a.download = `viz-${Date.now()}.png`;
      a.href = url;
      a.click();
    });
  };

  return (
    <div ref={reactFlowWrapper} style={{ width: '100%', height: '600px', background: '#0d0f14', borderRadius: '32px', border: '1px solid rgba(255,255,255,0.08)', position: 'relative', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes} edges={edges}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick} onPaneClick={onPaneClick}
        nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        fitView minZoom={0.05}
        attributionPosition="bottom-left" // Moves it away or we can hide it via CSS
        style={{ width: '100%', height: '100%' }}
      >
        <Background color="#1e293b" gap={24} size={1} variant="dots" />
        
        {/* We'll remove the default Controls entirely as they are causing the white block artifacts */}
        
        {selectedNodeData && (
          <Panel position="right" style={{ height: '100%', margin: 0, pointerEvents: 'none' }}>
            <div className={`glass-panel animate-slide-left`} style={{ 
              height: 'calc(100% - 40px)', 
              margin: '20px', 
              width: '340px', 
              pointerEvents: 'all',
              background: 'rgba(13, 15, 20, 0.95)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-20px 0 50px rgba(0,0,0,0.6)',
              borderRadius: '24px',
              overflow: 'hidden'
            }}>
              {/* Drawer Header */}
              <div style={{ 
                padding: '24px', 
                background: 'rgba(139, 92, 246, 0.1)', 
                borderBottom: '1px solid rgba(255,255,255,0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6', boxShadow: '0 0 10px #8b5cf6' }} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Concept Intelligence</span>
                </div>
                <button 
                  onClick={() => setSelectedNodeData(null)}
                  style={{ color: '#94a3b8', hoverColor: 'white', transition: 'all 0.2s' }}
                >
                  <Layout size={18} />
                </button>
              </div>

              {/* Drawer Content */}
              <div style={{ padding: '32px 24px', flex: 1, overflowY: 'auto' }}>
                <h4 style={{ color: 'white', fontSize: '1.6rem', marginBottom: '16px', fontWeight: 900, lineHeight: 1.2 }}>
                  {selectedNodeData.label}
                </h4>
                
                <div className="status-pill" style={{ display: 'inline-flex', marginBottom: '24px', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', borderColor: 'rgba(6, 182, 212, 0.3)' }}>
                  {selectedNodeData.type === 'core' ? 'CENTRAL PILLAR' : 'SUPPORTING DETAIL'}
                </div>

                <div style={{ position: 'relative', marginTop: '10px' }}>
                   <div style={{ position: 'absolute', left: '-24px', top: 0, bottom: 0, width: '4px', background: 'var(--accent-gradient)', opacity: 0.4 }} />
                   <p style={{ color: '#e2e8f0', fontSize: '1rem', lineHeight: 1.7, fontWeight: 400 }}>
                    {selectedNodeData.details || "No explicit definition provided. Explore connections to understand this concept better."}
                   </p>
                </div>

                {/* Future: Add more AI content here */}
                <div style={{ marginTop: '40px', padding: '20px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 700 }}>Quick Insight</div>
                  <div style={{ color: '#94a3b8', fontSize: '0.8rem', fontStyle: 'italic' }}>
                    "This concept is integral to the overall logical flow of the discussion."
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div style={{ padding: '20px', background: 'rgba(0,0,0,0.2)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <button 
                  onClick={() => setSelectedNodeData(null)}
                  style={{ 
                    width: '100%', padding: '12px', borderRadius: '12px', 
                    background: 'rgba(255,255,255,0.05)', color: 'white',
                    fontWeight: 600, fontSize: '0.85rem'
                  }}
                >
                  Close Insights
                </button>
              </div>
            </div>
          </Panel>
        )}

        <Panel position="top-right" style={{ display: 'flex', gap: '10px', margin: '20px' }}>
          {!selectedNodeData && (
            <button onClick={onDownload} className="magic-reveal-btn" style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', fontWeight: 700, padding: '10px 18px', borderRadius: '12px', boxShadow: '0 10px 20px rgba(139, 92, 246, 0.3)' }}>
              <Download size={18} style={{ marginRight: '8px' }} /> Export
            </button>
          )}
        </Panel>
        
        <Panel position="top-left" style={{ margin: '20px' }}>
          <div className="status-pill" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 16px', borderRadius: '14px', color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
             <Layout size={14} /> KNOWLEDGE MAP
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
};

export default FlowRenderer;
