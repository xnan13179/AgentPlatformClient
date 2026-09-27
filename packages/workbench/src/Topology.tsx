import { Maximize2, Minus, Plus } from "lucide-react";
import { useRef, useState } from "react";
import type { Asset, Edge, Geometry, Snapshot } from "./types";
import type { GraphDecorations } from "./workspace/contracts";
import { zoneName } from "./workspace/networkLabels";
type Props = {
  snapshot: Snapshot;
  geometry: Geometry;
  count: number;
  editing: boolean;
  selected: string;
  decorations: GraphDecorations;
  filter: string;
  onSelect: (id: string) => void;
  onDrop: (id: string, kind: string) => void;
  onEdge: (edge: Edge) => void;
};
export default function Topology(p: Props) {
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
      null,
    );
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [hover, setHover] = useState<string | null>(null);
  const g = p.geometry,
    visible = new Set(p.snapshot.nodes.slice(0, p.count).map((n) => n.id));
  const relevant = (n: Asset) =>
    p.filter === "all" ||
    (p.filter === "risk" && n.risk) ||
    (p.filter === "honey" &&
      p.decorations.markers.some((i) => i.host === n.id));
  function reset() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }
  return (
    <div className={"topology-canvas " + (p.editing ? "editing" : "")}>
      <div className="canvas-coordinate">
        {p.editing ? "DEPLOYMENT EDITOR" : "OBSERVATION GRAPH"}
        <span>
          {p.editing
            ? "拖放模板到目标节点 · 蓝色 + 表示可部署"
            : "拖动画布平移 · 点击连线查看依据"}
        </span>
      </div>
      <svg
        ref={svg}
        viewBox={`${pan.x} ${pan.y} ${g.width / zoom} ${g.height / zoom}`}
        aria-label={p.editing ? "蜜点部署编辑画布" : "网络拓扑画布"}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[data-node], [data-edge]")) return;
          drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const rect = e.currentTarget.getBoundingClientRect(),
            scale = Math.max(
              g.width / zoom / rect.width,
              g.height / zoom / rect.height,
            );
          setPan({
            x: drag.current.px - (e.clientX - drag.current.x) * scale,
            y: drag.current.py - (e.clientY - drag.current.y) * scale,
          });
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <defs>
          <pattern
            id="grid"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r=".8" fill="#31506d" />
          </pattern>
          <filter id="nodeGlow">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <marker
            id="flowArrow"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6" fill="#3c9ead" />
          </marker>
        </defs>
        <rect
          x={pan.x}
          y={pan.y}
          width={g.width / zoom}
          height={g.height / zoom}
          fill="url(#grid)"
          opacity=".25"
        />
        {g.zones.map((z, i) => (
          <g key={i} className="network-zone">
            <rect x={z.x} y={z.y} width={z.width} height={z.height} rx="15" />
            <text x={z.x + 20} y={z.y + 27}>
              {zoneName(z.label, p.snapshot.demo)}
            </text>
            <text className="zone-subnet" x={z.x + 20} y={z.y + 46}>
              {z.label.includes("/") ? z.label : "EVIDENCE-BASED CONNECTIONS"}
            </text>
          </g>
        ))}
        {p.snapshot.edges
          .filter((e) => visible.has(e.source) && visible.has(e.target))
          .map((e) => {
            const a = g.positions[e.source],
              b = g.positions[e.target];
            return (
              <g
                key={e.id}
                data-edge="true"
                role="button"
                tabIndex={0}
                aria-label={`查看${e.source}到${e.target}的连接证据`}
                onClick={() => p.onEdge(e)}
                onKeyDown={(k) => {
                  if (k.key === "Enter") p.onEdge(e);
                }}
                className={"network-edge " + e.kind}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className="edge-hit"
                />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  markerEnd={
                    e.kind === "communication" ? "url(#flowArrow)" : undefined
                  }
                />
              </g>
            );
          })}
        {p.snapshot.nodes
          .filter((n) => visible.has(n.id))
          .map((n) => {
            const pos = g.positions[n.id],
              allowed = p.decorations.eligible.includes(n.id),
              deployed = p.decorations.markers.filter((i) => i.host === n.id),
              preview = p.decorations.previewHost === n.id;
            return (
              <g
                key={n.id}
                data-node={n.id}
                className={`asset-node ${p.selected === n.id ? "selected" : ""} ${allowed ? "eligible" : "unavailable"} ${n.risk ? "risk" : ""} ${p.decorations.recommendations.includes(n.id) ? "recommended" : ""} ${hover === n.id ? "drop-hover" : ""}`}
                style={{ opacity: relevant(n) ? 1 : 0.18 }}
                transform={`translate(${pos.x},${pos.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${n.name} ${n.ip}${p.editing ? (allowed ? " 可部署" : " 不可部署") : ""}`}
                onClick={() => p.onSelect(n.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    p.onSelect(n.id);
                  }
                }}
                onDragOver={(e) => {
                  if (p.editing) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = allowed ? "copy" : "none";
                    setHover(n.id);
                  }
                }}
                onDragLeave={() => setHover(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setHover(null);
                  const t =
                    e.dataTransfer.getData("application/honeyagent-template") ||
                    e.dataTransfer.getData("text/plain");
                  if (p.editing && p.decorations.acceptedDropTypes.includes(t))
                    p.onDrop(n.id, t);
                }}
              >
                {p.editing && p.decorations.recommendations.includes(n.id) && (
                  <circle className="recommend-ring" r="45" />
                )}
                {p.editing && allowed && (
                  <circle className="eligible-ring" r="35" />
                )}
                <rect
                  className="node-back"
                  x="-26"
                  y="-26"
                  width="52"
                  height="52"
                  rx="12"
                />
                {["router", "switch"].includes(n.type) ? (
                  <g className="node-icon">
                    <rect x="-13" y="-8" width="26" height="16" rx="4" />
                    <path d="M-8 3h3m3 0h3m3 0h3M0 -8v-6m-5 0h10" />
                  </g>
                ) : (
                  <g className="node-icon">
                    <rect x="-11" y="-13" width="22" height="26" rx="3" />
                    <path d="M-6 -5h12M-6 2h12M-6 8h3" />
                  </g>
                )}
                {p.editing && allowed && !deployed.length && !preview && (
                  <g className="node-plus" transform="translate(25,-24)">
                    <circle r="10" />
                    <path d="M-4 0h8M0 -4v8" />
                  </g>
                )}
                {(deployed.length > 0 || preview) && (
                  <g
                    className={"honey-badge " + (preview ? "preview" : "")}
                    transform="translate(30,-26)"
                  >
                    <path d="M0 -15 L13 -7.5 L13 7.5 L0 15 L-13 7.5 L-13 -7.5Z" />
                    <text y="4" textAnchor="middle">
                      {preview ? "+" : deployed.length}
                    </text>
                  </g>
                )}
                <text className="node-name" textAnchor="middle" y="46">
                  {n.name.length > 11 ? n.name.slice(0, 10) + "…" : n.name}
                </text>
                <text className="node-ip" textAnchor="middle" y="62">
                  {n.ip || n.id}
                </text>
              </g>
            );
          })}
      </svg>
      {!p.count && (
        <div className="canvas-empty">
          <span>⌘</span>
          <h3>从观测，构建网络</h3>
          <p>开始动态发现，或导入网络观测数据。</p>
        </div>
      )}
      <div className="canvas-legend">
        {p.editing ? (
          <>
            <span>
              <i className="blue" />
              可部署
            </span>
            <span>
              <i className="purple" />
              推荐位置
            </span>
            <span>⬡ 已部署</span>
            <span>
              <i className="gray" />
              不可部署
            </span>
          </>
        ) : (
          <>
            <span>
              <i className="blue" />
              邻居连接
            </span>
            <span>
              <i className="amber" />
              推测可达
            </span>
            <span>
              <i className="teal" />
              通信关系
            </span>
          </>
        )}
      </div>
      <div className="zoom-controls">
        <button
          aria-label="缩小"
          onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
        >
          <Minus size={15} />
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          aria-label="放大"
          onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
        >
          <Plus size={15} />
        </button>
        <button aria-label="适应画布" onClick={reset}>
          <Maximize2 size={15} />
        </button>
      </div>
    </div>
  );
}
