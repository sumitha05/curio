"use client";

import "@xyflow/react/style.css";
import {
  Controls,
  type Edge,
  Handle,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type GraphConcept = { id: string; title: string; shortDescription: string };
export type GraphRelationship = { id: string; source: string; target: string; type: string; explanation: string };

type ConceptNode = Node<{ title: string; connected: boolean; active: boolean }, "concept">;

const elk = new ELK();
const NODE_HEIGHT = 44;
const FIT = { padding: 0.15, maxZoom: 1.1, minZoom: 0.55 };
const nodeWidth = (title: string) => Math.max(72, 34 + title.length * 8);

function ConceptPill({ data }: NodeProps<ConceptNode>) {
  const look = data.active
    ? "border-2 border-white bg-chip font-semibold text-white ring-[6px] ring-white/10"
    : data.connected
      ? "border border-transparent bg-chip text-ink"
      : "border border-dashed border-[#5a667a] bg-panel text-muted";
  return (
    <div className={`flex h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm whitespace-nowrap ${look}`}>
      <Handle type="target" position={Position.Top} className="!top-1/2 !left-1/2 !opacity-0" isConnectable={false} />
      {data.title}
      <Handle type="source" position={Position.Top} className="!top-1/2 !left-1/2 !opacity-0" isConnectable={false} />
    </div>
  );
}

const nodeTypes = { concept: ConceptPill };

function Graph({ concepts, relationships }: { concepts: GraphConcept[]; relationships: GraphRelationship[] }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ConceptNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const flow = useReactFlow();

  const connectedIds = useMemo(() => new Set(relationships.flatMap((r) => [r.source, r.target])), [relationships]);
  const byId = useMemo(() => new Map(concepts.map((c) => [c.id, c])), [concepts]);

  // Automatic layout: positions come from ELK, then the view fits the result.
  useEffect(() => {
    let cancelled = false;
    elk
      .layout({
        id: "root",
        layoutOptions: {
          "elk.algorithm": "stress",
          "elk.stress.desiredEdgeLength": "190",
          "elk.spacing.nodeNode": "60",
          "elk.separateConnectedComponents": "true",
          "elk.spacing.componentComponent": "70",
        },
        children: concepts.map((c) => ({ id: c.id, width: nodeWidth(c.title), height: NODE_HEIGHT })),
        edges: relationships.map((r) => ({ id: r.id, sources: [r.source], targets: [r.target] })),
      })
      .then((result) => {
        if (cancelled) return;
        const positions = new Map((result.children ?? []).map((n) => [n.id, { x: n.x ?? 0, y: n.y ?? 0 }]));
        setNodes(
          concepts.map((c) => ({
            id: c.id,
            type: "concept",
            position: positions.get(c.id) ?? { x: 0, y: 0 },
            data: { title: c.title, connected: connectedIds.has(c.id), active: false },
          })),
        );
        requestAnimationFrame(() => flow.fitView(FIT));
      });
    return () => {
      cancelled = true;
    };
  }, [concepts, relationships, connectedIds, setNodes, flow]);

  // Highlight the selected concept and its connections.
  useEffect(() => {
    setNodes((current) => current.map((n) => ({ ...n, data: { ...n.data, active: n.id === selectedId } })));
    setEdges(
      relationships.map((r) => {
        const active = selectedId !== null && (r.source === selectedId || r.target === selectedId);
        return {
          id: r.id,
          source: r.source,
          target: r.target,
          type: "straight",
          label: active ? r.type.toLowerCase() : undefined,
          labelStyle: { fill: "#ffffff", fontSize: 12 },
          labelBgStyle: { fill: "#0d1017" },
          labelBgPadding: [8, 3] as [number, number],
          labelBgBorderRadius: 6,
          style: { stroke: active ? "#ffffff" : "#3a4558", strokeWidth: active ? 2 : 1.5 },
        };
      }),
    );
  }, [selectedId, relationships, setNodes, setEdges]);

  // The panel changes the graph's size: refit on desktop, centre on the selected concept on a phone.
  useEffect(() => {
    const timer = setTimeout(() => {
      const node = selectedId ? flow.getNode(selectedId) : undefined;
      if (node && window.innerWidth < 768) {
        flow.setCenter(node.position.x + (node.measured?.width ?? 120) / 2, node.position.y + NODE_HEIGHT / 2, { zoom: 0.9, duration: 300 });
      } else {
        flow.fitView({ ...FIT, duration: 300 });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [selectedId, flow]);

  const matches = query.trim()
    ? concepts.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : [];

  function focus(id: string) {
    setSelectedId(id);
    setQuery("");
    const node = flow.getNode(id);
    if (node) {
      setTimeout(() => flow.setCenter(node.position.x + nodeWidth(byId.get(id)?.title ?? "") / 2, node.position.y + NODE_HEIGHT / 2, { zoom: 1.1, duration: 400 }), 400);
    }
  }

  const selected = selectedId ? byId.get(selectedId) : undefined;
  const connections = selected
    ? relationships
        .filter((r) => r.source === selected.id || r.target === selected.id)
        .map((r) => {
          const outgoing = r.source === selected.id;
          return { id: r.id, outgoing, type: r.type, explanation: r.explanation, other: byId.get(outgoing ? r.target : r.source) };
        })
    : [];

  return (
    <div className="flex h-[calc(100dvh-var(--bottom-nav))] flex-col md:h-dvh">
      <div className="relative z-10 flex flex-wrap items-center gap-3 px-4 py-3 md:px-6 md:py-4">
        <h1 className="display mr-3 text-[28px] leading-[34px]">Universe</h1>
        <div className="relative min-w-52 flex-1 md:max-w-xs">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Find a concept"
            placeholder="Find a concept"
            className="field !min-h-11 !bg-panel"
          />
          {matches.length > 0 && (
            <ul className="absolute inset-x-0 top-full mt-1 overflow-hidden rounded-[10px] bg-raised shadow-xl">
              {matches.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => focus(c.id)} className="flex min-h-11 w-full cursor-pointer items-center px-4 text-left hover:bg-chip">
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="ml-auto hidden text-xs text-dim md:block">
          {concepts.length} concepts · {relationships.length} connections · dashed = not connected yet
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section aria-label="Knowledge graph" className="min-h-0 flex-1 bg-[radial-gradient(circle_at_50%_45%,#151b27_0,#0d1017_70%)]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_, node) => setSelectedId(node.id)}
            onPaneClick={() => setSelectedId(null)}
            nodesConnectable={false}
            elevateEdgesOnSelect={false}
            minZoom={0.2}
            proOptions={{ hideAttribution: true }}
          >
            <Controls showInteractive={false} position="bottom-right" className="max-md:!hidden" />
          </ReactFlow>
        </section>

        {selected && (
          <aside aria-label="Concept details" className="flex max-h-[45%] flex-none flex-col gap-4 overflow-y-auto bg-panel p-5 md:max-h-none md:w-[360px] md:p-6">
            <div className="flex flex-col gap-2">
              <h2 className="display text-[32px] leading-[38px]">{selected.title}</h2>
              <p className="text-soft">{selected.shortDescription || "Quick capture · no description yet"}</p>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="eyebrow">Connections</h3>
              {connections.length === 0 && <p className="text-muted">Not connected yet.</p>}
              {connections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => c.other && focus(c.other.id)}
                  className="flex cursor-pointer flex-col gap-0.5 rounded-[10px] bg-raised p-3 text-left hover:bg-chip"
                >
                  <span className="text-xs text-muted">{c.outgoing ? `${c.type} →` : `← ${c.type}`}</span>
                  <span>{c.other?.title}</span>
                  {c.explanation && <span className="text-xs text-muted">{c.explanation}</span>}
                </button>
              ))}
            </div>
            <div className="mt-auto flex gap-2 pt-2">
              <Link href={`/concepts/${selected.id}#connections`} className="btn btn-outline flex-1">
                Connect
              </Link>
              <Link href={`/concepts/${selected.id}`} className="btn btn-secondary flex-1">
                Open full note
              </Link>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

export function GraphView(props: { concepts: GraphConcept[]; relationships: GraphRelationship[] }) {
  return (
    <ReactFlowProvider>
      <Graph {...props} />
    </ReactFlowProvider>
  );
}
