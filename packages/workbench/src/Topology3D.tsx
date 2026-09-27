import { Minus, Move3D, Plus, RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { project3D, worldPoint } from "./lib/space.mjs";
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
const initialCamera = { yaw: -0.28, pitch: 0.68, zoom: 1.12 };
export default function Topology3D(p: Props) {
  const [camera, setCamera] = useState(initialCamera),
    [hover, setHover] = useState("");
  const canvas = useRef<HTMLDivElement>(null),
    drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(
      null,
    ),
    id = useId().replaceAll(":", "");
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setCamera((c) => ({
        ...c,
        zoom: Math.max(
          0.55,
          Math.min(2.4, c.zoom + (e.deltaY > 0 ? -0.07 : 0.07)),
        ),
      }));
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);
  const g = p.geometry,
    visible = p.snapshot.nodes.slice(0, p.count),
    visibleIds = new Set(visible.map((n) => n.id));
  const world = (x: number, z: number, h = 0) =>
    worldPoint(x, z, h, g.width, g.height);
  const project = (point: { x: number; y: number; z: number }) =>
    project3D(point, camera);
  const height = (n: Asset) =>
    n.type === "router"
      ? 86
      : n.type === "switch"
        ? 62
        : n.type === "server"
          ? 42
          : 25;
  const nodeWorld = (n: Asset) =>
    world(g.positions[n.id].x, g.positions[n.id].y, height(n));
  const polygon = (points: { x: number; y: number; z: number }[]) =>
    points
      .map((v) => {
        const a = project(v);
        return a.x + "," + a.y;
      })
      .join(" ");
  const relevant = (n: Asset) =>
    p.filter === "all" ||
    (p.filter === "risk" && n.risk) ||
    (p.filter === "honey" &&
      p.decorations.markers.some((i) => i.host === n.id));
  const nodes = [...visible].sort(
    (a, b) => project(nodeWorld(b)).depth - project(nodeWorld(a)).depth,
  );
  const zoom = (amount: number) =>
    setCamera((c) => ({
      ...c,
      zoom: Math.max(0.55, Math.min(2.4, c.zoom + amount)),
    }));
  return (
    <div
      ref={canvas}
      className={"topology-canvas space-canvas " + (p.editing ? "editing" : "")}
    >
      <div className="space-heading">
        <span>
          <Move3D size={15} />{" "}
          {p.editing ? "DECEPTION FIELD" : "NETWORK CONSTELLATION"}
        </span>
        <small>拖动旋转 · 滚轮缩放 · 点击节点查看详情</small>
      </div>
      <div className="space-count">
        <i />
        {p.count.toString().padStart(2, "0")}
        <small>ASSETS OBSERVED</small>
      </div>
      <svg
        viewBox="0 0 1100 700"
        aria-label={p.editing ? "3D 蜜点部署画布" : "3D 网络拓扑画布"}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[data-node],[data-edge]")) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            yaw: camera.yaw,
            pitch: camera.pitch,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (!start) return;
          const yaw = start.yaw + (e.clientX - start.x) * 0.005,
            pitch = Math.max(
              0.2,
              Math.min(1.35, start.pitch + (e.clientY - start.y) * 0.004),
            );
          setCamera((c) => ({ ...c, yaw, pitch }));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <defs>
          <radialGradient id={id + "halo"}>
            <stop stopColor="#2586ff" stopOpacity=".22" />
            <stop offset="1" stopColor="#2586ff" stopOpacity="0" />
          </radialGradient>
          <filter id={id + "glow"} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>
        <ellipse
          cx="550"
          cy="390"
          rx="430"
          ry="245"
          fill={"url(#" + id + "halo)"}
        />
        <g className="space-floor">
          {Array.from({ length: 19 }, (_, i) => {
            const k = i / 18;
            const a = project(world(k * g.width, 0)),
              b = project(world(k * g.width, g.height)),
              c = project(world(0, k * g.height)),
              d = project(world(g.width, k * g.height));
            return (
              <g key={i}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                <line x1={c.x} y1={c.y} x2={d.x} y2={d.y} />
              </g>
            );
          })}
        </g>
        {g.zones.map((z, i) => {
          const pos = project(world(z.x + z.width / 2, z.y + z.height - 10));
          return (
            <g className="space-zone" key={i}>
              <polygon
                points={polygon([
                  world(z.x, z.y),
                  world(z.x + z.width, z.y),
                  world(z.x + z.width, z.y + z.height),
                  world(z.x, z.y + z.height),
                ])}
              />
              <text x={pos.x} y={pos.y + 14} textAnchor="middle">
                {zoneName(z.label, p.snapshot.demo)}
              </text>
            </g>
          );
        })}
        {p.snapshot.edges
          .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
          .map((e) => {
            const na = p.snapshot.nodes.find((n) => n.id === e.source)!,
              nb = p.snapshot.nodes.find((n) => n.id === e.target)!;
            const a = nodeWorld(na),
              b = nodeWorld(nb),
              pa = project(a),
              pb = project(b),
              mid = project({
                x: (a.x + b.x) / 2,
                y: Math.max(a.y, b.y) + 55,
                z: (a.z + b.z) / 2,
              });
            const path = `M${pa.x} ${pa.y}Q${mid.x} ${mid.y} ${pb.x} ${pb.y}`;
            return (
              <g
                className={"space-edge " + e.kind}
                key={e.id}
                data-edge={e.id}
                role="button"
                tabIndex={0}
                aria-label={"连接证据 " + e.source + " → " + e.target}
                onClick={() => p.onEdge(e)}
                onKeyDown={(k) => {
                  if (k.key === "Enter") p.onEdge(e);
                }}
              >
                <path className="space-edge-hit" d={path} />
                <path d={path} />
                <circle className="space-particle" r="2.6">
                  <animateMotion
                    dur={e.kind === "communication" ? "2.8s" : "5s"}
                    repeatCount="indefinite"
                    path={path}
                  />
                </circle>
              </g>
            );
          })}
        {nodes.map((n) => {
          const pos = nodeWorld(n),
            screen = project(pos),
            floor = project({ ...pos, y: 0 }),
            r = n.type === "router" ? 18 : 14,
            selected = p.selected === n.id,
            allowed = p.decorations.eligible.includes(n.id),
            instance = p.decorations.markers.some((i) => i.host === n.id),
            preview = p.decorations.previewHost === n.id;
          const point = (x: number, y: number, z: number) => ({
            x: pos.x + x,
            y: pos.y + y,
            z: pos.z + z,
          });
          const back = [
              point(-r, -r, -r),
              point(r, -r, -r),
              point(r, r, -r),
              point(-r, r, -r),
            ],
            front = [
              point(-r, -r, r),
              point(r, -r, r),
              point(r, r, r),
              point(-r, r, r),
            ];
          return (
            <g
              data-node={n.id}
              key={n.id}
              className={
                "space-node " +
                (selected ? "selected " : "") +
                (n.risk ? "risk " : "") +
                (instance ? "honey " : "") +
                (p.editing && !allowed ? "unavailable " : "") +
                (hover === n.id ? "drop-hover " : "")
              }
              style={{ opacity: relevant(n) ? 1 : 0.15 }}
              role="button"
              tabIndex={0}
              aria-label={
                n.name +
                " " +
                n.ip +
                (p.editing ? (allowed ? " 可部署" : " 不可部署") : "")
              }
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
                  setHover(n.id);
                  e.dataTransfer.dropEffect = allowed ? "copy" : "none";
                }
              }}
              onDragLeave={() => setHover("")}
              onDrop={(e) => {
                e.preventDefault();
                setHover("");
                const t =
                  e.dataTransfer.getData("application/honeyagent-template") ||
                  e.dataTransfer.getData("text/plain");
                if (p.editing && p.decorations.acceptedDropTypes.includes(t))
                  p.onDrop(n.id, t);
              }}
            >
              <ellipse
                className="node-ground"
                cx={floor.x}
                cy={floor.y}
                rx={27 * screen.scale}
                ry={10 * screen.scale}
              />
              <line
                className="node-uplink"
                x1={floor.x}
                y1={floor.y}
                x2={screen.x}
                y2={screen.y}
              />
              {(selected || p.decorations.recommendations.includes(n.id)) && (
                <ellipse
                  className={
                    "space-orbit " +
                    (p.decorations.recommendations.includes(n.id)
                      ? "recommended"
                      : "")
                  }
                  cx={floor.x}
                  cy={floor.y}
                  rx={41 * screen.scale}
                  ry={16 * screen.scale}
                />
              )}
              <g className="node-volume">
                {[
                  { name: "back", points: back },
                  {
                    name: "side",
                    points: [back[0], front[0], front[3], back[3]],
                  },
                  {
                    name: "side",
                    points: [back[1], front[1], front[2], back[2]],
                  },
                  { name: "front", points: front },
                  {
                    name: "top",
                    points: [back[3], back[2], front[2], front[3]],
                  },
                ]
                  .map((face, index) => ({
                    ...face,
                    index,
                    depth:
                      face.points.reduce(
                        (total, v) => total + project(v).depth,
                        0,
                      ) / 4,
                  }))
                  .sort((a, b) => b.depth - a.depth)
                  .map((face) => (
                    <polygon
                      key={face.index}
                      className={"cube-" + face.name}
                      points={polygon(face.points)}
                    />
                  ))}
              </g>
              <circle
                className="node-core"
                cx={screen.x}
                cy={screen.y}
                r={4 * screen.scale}
              />
              <circle
                className="node-core-glow"
                cx={screen.x}
                cy={screen.y}
                r={9 * screen.scale}
                filter={"url(#" + id + "glow)"}
              />
              {p.editing && allowed && (
                <circle
                  className="space-deploy-ring"
                  cx={screen.x}
                  cy={screen.y}
                  r={29 * screen.scale}
                />
              )}
              {(instance || preview) && (
                <g
                  transform={`translate(${screen.x + 25 * screen.scale},${screen.y - 24 * screen.scale})`}
                  className="space-honey-badge"
                >
                  <path d="M0 -11L10 -5V5L0 11L-10 5V-5Z" />
                  <text textAnchor="middle" y="4">
                    {preview ? "+" : "H"}
                  </text>
                </g>
              )}
              {p.editing && allowed && !instance && !preview && (
                <text
                  className="space-plus"
                  x={screen.x + 26 * screen.scale}
                  y={screen.y - 18 * screen.scale}
                >
                  ＋
                </text>
              )}
              <text
                className="space-node-label"
                textAnchor="middle"
                x={screen.x}
                y={screen.y + 34 * screen.scale}
              >
                {n.name.length > 12 ? n.name.slice(0, 11) + "…" : n.name}
              </text>
              <text
                className="space-node-ip"
                textAnchor="middle"
                x={screen.x}
                y={screen.y + 48 * screen.scale}
              >
                {n.ip}
              </text>
            </g>
          );
        })}
      </svg>
      {!p.count && (
        <div className="canvas-empty">
          <span>⌘</span>
          <h3>正在构建网络空间</h3>
          <p>资产将按观测记录逐个出现</p>
        </div>
      )}
      <div className="canvas-legend">
        <span>
          <i className="blue" />
          邻居连接
        </span>
        <span>
          <i className="amber" />
          推测关系
        </span>
        <span>
          <i className="teal" />
          通信流
        </span>
        {p.editing && (
          <span>
            <i className="purple" />
            蜜点 / 推荐
          </span>
        )}
      </div>
      <div className="zoom-controls">
        <button aria-label="缩小" onClick={() => zoom(-0.15)}>
          <Minus size={15} />
        </button>
        <span>{Math.round(camera.zoom * 100)}%</span>
        <button aria-label="放大" onClick={() => zoom(0.15)}>
          <Plus size={15} />
        </button>
        <button
          aria-label="重置 3D 视角"
          onClick={() => setCamera(initialCamera)}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
}
