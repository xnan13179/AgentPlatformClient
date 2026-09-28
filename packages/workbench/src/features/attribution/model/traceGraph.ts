import {
  LAYER_ORDER,
  TYPE_STYLE,
  type ExpandBatch,
  type TraceEdge,
  type TraceLayer,
  type TraceNode,
} from "./traceTypes";

export type PositionedNode = {
  node: TraceNode;
  x: number;
  y: number;
};

const LAYER_GAP = 200;
const ROW_GAP = 104;
const TOP_PAD = 72;
const LEFT_PAD = 90;

export function computeLayerGrid(nodes: TraceNode[]): {
  positioned: PositionedNode[];
  width: number;
  height: number;
} {
  const perLayer: Record<TraceLayer, TraceNode[]> = {
    L0: [],
    L1: [],
    L2: [],
    L3: [],
    L4: [],
  };
  for (const n of nodes) {
    perLayer[n.layer].push(n);
  }
  for (const list of Object.values(perLayer)) {
    list.sort((a, b) => TYPE_STYLE[a.type].rank - TYPE_STYLE[b.type].rank);
  }
  const maxRows = Math.max(
    1,
    ...Object.values(perLayer).map((list) => list.length),
  );
  const positioned: PositionedNode[] = [];
  for (const [layer, list] of Object.entries(perLayer) as [TraceLayer, TraceNode[]][]) {
    const layerIndex = LAYER_ORDER[layer];
    list.forEach((node, idx) => {
      const center = (list.length - 1) / 2;
      positioned.push({
        node,
        x: LEFT_PAD + layerIndex * LAYER_GAP,
        y: TOP_PAD + (idx - center) * ROW_GAP + ((maxRows - 1) * ROW_GAP) / 2,
      });
    });
  }
  return {
    positioned,
    width: LEFT_PAD * 2 + 4 * LAYER_GAP + 80,
    height: TOP_PAD * 2 + maxRows * ROW_GAP,
  };
}

export function buildAdjacency(edges: TraceEdge[]): {
  outgoing: Map<string, string[]>;
  incoming: Map<string, string[]>;
} {
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  for (const e of edges) {
    if (!outgoing.has(e.source)) outgoing.set(e.source, []);
    outgoing.get(e.source)!.push(e.target);
    if (!incoming.has(e.target)) incoming.set(e.target, []);
    incoming.get(e.target)!.push(e.source);
  }
  return { outgoing, incoming };
}

export function tracePath(
  edges: TraceEdge[],
  startId: string,
  direction: "up" | "down" | "both",
): { nodes: Set<string>; edges: Set<string> } {
  const { outgoing, incoming } = buildAdjacency(edges);
  const nodes = new Set<string>([startId]);
  const edgeIds = new Set<string>();
  const walk = (from: string, map: Map<string, string[]>) => {
    const queue = [from];
    const seen = new Set<string>([from]);
    while (queue.length) {
      const cur = queue.shift()!;
      for (const next of map.get(cur) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          nodes.add(next);
          queue.push(next);
        }
      }
    }
  };
  walk(startId, direction === "up" ? incoming : outgoing);
  if (direction === "both") {
    walk(startId, incoming);
    walk(startId, outgoing);
  }
  for (const e of edges) {
    if (nodes.has(e.source) && nodes.has(e.target)) edgeIds.add(e.id);
  }
  return { nodes, edges: edgeIds };
}

export function neighborsOf(edges: TraceEdge[], nodeId: string): Set<string> {
  const set = new Set<string>();
  for (const e of edges) {
    if (e.source === nodeId) set.add(e.target);
    if (e.target === nodeId) set.add(e.source);
  }
  return set;
}

export function degreeOf(edges: TraceEdge[], nodeId: string): number {
  return edges.filter((e) => e.source === nodeId || e.target === nodeId).length;
}

export function upstreamEdges(edges: TraceEdge[], nodeId: string): TraceEdge[] {
  return edges.filter((e) => e.target === nodeId);
}

export function downstreamEdges(edges: TraceEdge[], nodeId: string): TraceEdge[] {
  return edges.filter((e) => e.source === nodeId);
}

export function edgeCurve(
  a: { x: number; y: number },
  b: { x: number; y: number },
): string {
  const mid = (a.x + b.x) / 2;
  return `M${a.x},${a.y} C${mid},${a.y} ${mid},${b.y} ${b.x},${b.y}`;
}

// 增量合并（展开/下钻时调用）：按 id 去重，返回合并结果与新加入的 id。
export function mergeGraph(
  baseNodes: TraceNode[],
  baseEdges: TraceEdge[],
  addNodes: TraceNode[],
  addEdges: TraceEdge[],
): { nodes: TraceNode[]; edges: TraceEdge[]; addedNodeIds: string[] } {
  const nodeIds = new Set(baseNodes.map((n) => n.id));
  const edgeIds = new Set(baseEdges.map((e) => e.id));
  const addedNodeIds: string[] = [];
  const nodes = [...baseNodes];
  for (const n of addNodes) {
    if (!nodeIds.has(n.id)) {
      nodeIds.add(n.id);
      nodes.push(n);
      addedNodeIds.push(n.id);
    }
  }
  const edges = [...baseEdges];
  for (const e of addEdges) {
    if (!edgeIds.has(e.id)) {
      edgeIds.add(e.id);
      edges.push(e);
    }
  }
  return { nodes, edges, addedNodeIds };
}

// 撤销一个批次：移除该批引入、且不被其他批次引用的节点与边。
export function subtractBatch(
  nodes: TraceNode[],
  edges: TraceEdge[],
  batch: ExpandBatch,
): { nodes: TraceNode[]; edges: TraceEdge[] } {
  const keepNodes = nodes.filter((n) => !batch.nodeIds.includes(n.id));
  const removedIds = new Set(batch.nodeIds);
  const keepEdges = edges.filter(
    (e) =>
      !batch.edgeIds.includes(e.id) &&
      !removedIds.has(e.source) &&
      !removedIds.has(e.target),
  );
  return { nodes: keepNodes, edges: keepEdges };
}
