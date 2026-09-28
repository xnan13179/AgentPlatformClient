import {
  Crosshair,
  Layers,
  Loader2,
  Maximize2,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Search,
  SquareStack,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  computeLayerGrid,
  edgeCurve,
  neighborsOf,
  tracePath,
} from "../model/traceGraph";
import {
  EDGE_KIND_LABELS,
  LAYERS,
  TIME_RANGE_LABELS,
  TYPE_STYLE,
  edgeLabelVisible,
  edgeStroke,
  type DrillKind,
  type TraceEdge,
  type TraceLayer,
  type TraceNode,
  type TraceSubgraph,
  type TraceTimeRange,
} from "../model/traceTypes";
import { QUERIABLE_IPS, type AssetHint } from "../model/traceData";

export type TraceDirection = "up" | "down" | "both";

function subBadge(node: TraceNode): string {
  if (node.type === "focus_ip") return `风险 ${node.risk_score ?? "-"}`;
  if (node.type === "attacker") return `${node.member_count} IP · ${node.session_count} 会话`;
  if (node.type === "family_cluster")
    return `${node.member_count} 成员 · 置信 ${(node.family_confidence ?? 0).toFixed(2)}`;
  if (node.type === "controlled_ip" || node.type === "family_member")
    return `风险 ${node.risk_score ?? "-"}`;
  if (node.type === "related_ip")
    return node.expandable ? `+${node.expandable} 待展开` : `风险 ${node.risk_score ?? "-"}`;
  if (node.type === "credential") return `${node.attempts} 次尝试`;
  if (node.type === "tool") return `${node.usage_count} 次使用`;
  if (node.type.startsWith("evidence")) return `${node.total} 条`;
  if (node.type === "intent") return "高置信";
  if (node.type === "action") return node.level === "high" ? "高优先" : "常规";
  return "";
}

function ipOf(node: TraceNode): string {
  return node.id.startsWith("ip:") ? node.id.slice(3) : node.label;
}

type CtxItem = {
  key: string;
  label: string;
  hint?: string;
  run: () => void;
};

export default function TraceGraphCanvas({
  graph,
  selectedId,
  onSelect,
  traceDir,
  onTrace,
  onClearTrace,
  loading,
  focusIp,
  onQuery,
  timeRange,
  onTimeRange,
  onExpandIp,
  onDrill,
  onUndo,
  canUndo,
  onHop2,
  freshIds,
  assets,
  onLocateTopology,
}: {
  graph: TraceSubgraph;
  selectedId: string;
  onSelect: (node: TraceNode) => void;
  traceDir: TraceDirection | null;
  onTrace: (dir: TraceDirection) => void;
  onClearTrace: () => void;
  loading: boolean;
  focusIp: string;
  onQuery: (ip: string) => void;
  timeRange: TraceTimeRange;
  onTimeRange: (range: TraceTimeRange) => void;
  onExpandIp: (node: TraceNode) => void;
  onDrill: (kind: DrillKind, node: TraceNode) => void;
  onUndo: () => void;
  canUndo: boolean;
  onHop2: () => void;
  freshIds: ReadonlySet<string>;
  assets: AssetHint[];
  onLocateTopology: (ip: string) => void;
}) {
  const { nodes, edges } = graph;
  const [layerVisible, setLayerVisible] = useState<Record<TraceLayer, boolean>>({
    L0: true,
    L1: true,
    L2: true,
    L3: true,
    L4: true,
  });
  const [hoverId, setHoverId] = useState<string>("");
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [ctx, setCtx] = useState<{ x: number; y: number; node: TraceNode } | null>(
    null,
  );
  const [queryInput, setQueryInput] = useState(focusIp);
  const dragRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(
    null,
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setView((v) => ({
        ...v,
        k: Math.min(2.2, Math.max(0.45, v.k * (e.deltaY < 0 ? 1.12 : 0.89))),
      }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const assetIpSet = useMemo(
    () => new Set(assets.map((a) => a.ip)),
    [assets],
  );
  const suggestions = useMemo(
    () => [
      ...QUERIABLE_IPS.map((ip) => ({ ip, name: "演示研判对象" })),
      ...assets.map((a) => ({ ip: a.ip, name: a.risk ? `${a.name} · 风险资产` : a.name })),
    ],
    [assets],
  );

  useEffect(() => setQueryInput(focusIp), [focusIp]);
  useEffect(() => {
    setHiddenIds(new Set());
    setCtx(null);
  }, [graph.focus_ip]);

  const visibleNodes = useMemo(
    () => nodes.filter((n) => layerVisible[n.layer] && !hiddenIds.has(n.id)),
    [nodes, layerVisible, hiddenIds],
  );
  const visibleEdges = useMemo(
    () =>
      edges.filter(
        (e) =>
          visibleNodes.some((n) => n.id === e.source) &&
          visibleNodes.some((n) => n.id === e.target),
      ),
    [edges, visibleNodes],
  );
  const layout = useMemo(() => computeLayerGrid(visibleNodes), [visibleNodes]);
  const posMap = useMemo(
    () => new Map(layout.positioned.map((p) => [p.node.id, p])),
    [layout],
  );
  const nodeMap = useMemo(
    () => new Map(nodes.map((n) => [n.id, n])),
    [nodes],
  );

  const highlight = useMemo(
    () =>
      traceDir && nodeMap.has(selectedId)
        ? tracePath(edges, selectedId, traceDir)
        : null,
    [traceDir, selectedId, edges, nodeMap],
  );
  const neighbors = useMemo(
    () => (hoverId ? neighborsOf(visibleEdges, hoverId) : null),
    [hoverId, visibleEdges],
  );

  const nodeVisualState = (id: string): string => {
    if (highlight) return highlight.nodes.has(id) ? "on-path" : "off-path";
    if (hoverId) {
      if (id === hoverId || neighbors?.has(id)) return "near";
      return "far";
    }
    return "idle";
  };

  const edgeVisual = (e: TraceEdge): { cls: string; opacity: number } => {
    const onPath = highlight?.edges.has(e.id) ?? false;
    if (highlight)
      return {
        cls: onPath ? "on-path" : "off-path",
        opacity: onPath ? 1 : 0.06,
      };
    if (hoverId && (e.source === hoverId || e.target === hoverId))
      return { cls: "near", opacity: 0.95 };
    if (hoverId) return { cls: "idle", opacity: 0.12 };
    return { cls: "idle", opacity: 0.4 + e.strength * 0.4 };
  };

  const handleDblClick = (node: TraceNode) => {
    if (node.type === "related_ip" && node.expandable) {
      onExpandIp(node);
      return;
    }
    if (node.type === "attacker" || node.type === "family_cluster") {
      onDrill("group", node);
      return;
    }
    if (node.type === "tool") {
      onDrill("tool", node);
      return;
    }
    onSelect(node);
  };

  const buildMenu = (node: TraceNode): { title: string; items: CtxItem[] }[] => {
    const probe: CtxItem[] = [];
    if (node.type === "related_ip" && node.expandable)
      probe.push({
        key: "expand",
        label: `展开关联 IP`,
        hint: `+${node.expandable}`,
        run: () => onExpandIp(node),
      });
    if (node.type === "attacker" || node.type === "family_cluster")
      probe.push({
        key: "group",
        label: "展开团伙成员",
        hint: `${node.member_count ?? "-"}`,
        run: () => onDrill("group", node),
      });
    if (node.type === "tool")
      probe.push({
        key: "samples",
        label: "查看命中样本",
        run: () => onDrill("tool", node),
      });
    if (node.id.startsWith("ip:"))
      probe.push({
        key: "pivot",
        label: "设为研判对象",
        hint: ipOf(node),
        run: () => onQuery(ipOf(node)),
      });
    if (node.type === "focus_ip")
      probe.push({
        key: "hop2",
        label: "二跳展开全部关联",
        run: onHop2,
      });

    const trace: CtxItem[] = [
      { key: "up", label: "追溯上游 · 从哪来", run: () => { onSelect(node); onTrace("up"); } },
      { key: "down", label: "追踪下游 · 到哪去", run: () => { onSelect(node); onTrace("down"); } },
      { key: "both", label: "双向全链路", run: () => { onSelect(node); onTrace("both"); } },
    ];
    if (traceDir) trace.push({ key: "clear", label: "清除路径高亮", run: onClearTrace });

    const viewItems: CtxItem[] = [
      {
        key: "focus",
        label: "复位视图",
        run: () => {
          setView({ x: 0, y: 0, k: 1 });
          setHiddenIds(new Set());
        },
      },
      {
        key: "isolate",
        label: "仅保留邻域",
        run: () => {
          const near = neighborsOf(edges, node.id);
          setHiddenIds(
            new Set(nodes.filter((n) => !near.has(n.id) && n.id !== node.id).map((n) => n.id)),
          );
        },
      },
      {
        key: "hide",
        label: "隐藏该节点",
        run: () => setHiddenIds((s) => new Set(s).add(node.id)),
      },
    ];
    if (hiddenIds.size)
      viewItems.push({
        key: "show",
        label: "显示已隐藏节点",
        hint: `${hiddenIds.size}`,
        run: () => setHiddenIds(new Set()),
      });

    const ops: CtxItem[] = [];
    if (node.id.startsWith("ip:") || node.type.startsWith("evidence"))
      ops.push({
        key: "copy",
        label: "复制节点值",
        run: () => navigator.clipboard?.writeText(node.label),
      });
    if (node.id.startsWith("ip:") && assetIpSet.has(ipOf(node)))
      ops.push({
        key: "locate",
        label: "在网络拓扑中定位",
        run: () => onLocateTopology(ipOf(node)),
      });
    if (canUndo)
      ops.push({ key: "undo", label: "撤销上次展开", run: onUndo });

    return [
      { title: "探查展开", items: probe },
      { title: "溯源路径", items: trace },
      { title: "视图控制", items: viewItems },
      { title: "节点操作", items: ops },
    ].filter((g) => g.items.length > 0);
  };

  const hoverNode = hoverId ? nodeMap.get(hoverId) : null;

  return (
    <div className="trace-stage" ref={stageRef}>
      <div className="trace-querybar">
        <div className="trace-search">
          <Search size={14} />
          <input
            key={focusIp}
            value={queryInput}
            list="trace-ip-suggestions"
            placeholder="输入 IP 发起溯源（支持拓扑资产 IP）"
            spellCheck={false}
            onChange={(e) => setQueryInput(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter" && queryInput) onQuery(queryInput);
            }}
          />
          <datalist id="trace-ip-suggestions">
            {suggestions.map((s) => (
              <option key={s.ip} value={s.ip}>
                {s.name}
              </option>
            ))}
          </datalist>
          <button
            className="primary"
            disabled={loading || !queryInput}
            onClick={() => onQuery(queryInput)}
          >
            {loading ? <Loader2 size={13} className="spin" /> : <MousePointerClick size={13} />}
            溯源
          </button>
        </div>
        <div className="trace-range">
          {(Object.keys(TIME_RANGE_LABELS) as TraceTimeRange[]).map((r) => (
            <button
              key={r}
              className={timeRange === r ? "active" : ""}
              onClick={() => onTimeRange(r)}
            >
              {TIME_RANGE_LABELS[r]}
            </button>
          ))}
        </div>
        <div className="trace-tools">
          <button onClick={onHop2} disabled={loading} title="展开所有待展开的关联 IP">
            <SquareStack size={13} />
            二跳展开
          </button>
          <button onClick={onUndo} disabled={!canUndo} title="Ctrl+Z 撤销上次展开">
            <RotateCcw size={13} />
            撤销
          </button>
          <button
            onClick={() => onQuery(focusIp)}
            disabled={loading}
            title="按当前时间范围重建子图"
          >
            <RefreshCw size={13} className={loading ? "spin" : undefined} />
            刷新
          </button>
          <button
            onClick={() => {
              setView({ x: 0, y: 0, k: 1 });
              setHiddenIds(new Set());
            }}
            title="重置视图"
          >
            <Maximize2 size={13} />
            复位
          </button>
          <span className="scenario-tag">
            {visibleNodes.length} 节点 · {visibleEdges.length} 关联
            {hiddenIds.size ? ` · 已隐藏 ${hiddenIds.size}` : ""}
          </span>
        </div>
      </div>
      <div className="trace-toolbar">
        <div className="segmented">
          <span className="segmented-label">
            <Crosshair size={13} />
            溯源图谱 · {focusIp}
          </span>
        </div>
        <div className="layer-switch">
          <Layers size={13} />
          {LAYERS.map((l) => (
            <button
              key={l.key}
              className={layerVisible[l.key] ? "active" : ""}
              style={{ "--lc": l.color } as React.CSSProperties}
              onClick={() =>
                setLayerVisible((s) => ({ ...s, [l.key]: !s[l.key] }))
              }
            >
              <i />
              {l.name}
            </button>
          ))}
        </div>
        <div className="trace-tools">
          {traceDir && (
            <button className="primary" onClick={onClearTrace}>
              清除路径高亮
            </button>
          )}
          <span className="scenario-tag">合成数据 · 演示用</span>
        </div>
      </div>
      <div
        ref={canvasRef}
        className="trace-canvas"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).classList.contains("trace-canvas-svg")) {
            setCtx(null);
            dragRef.current = { px: e.clientX, py: e.clientY, ox: view.x, oy: view.y };
          }
        }}
        onMouseMove={(e) => {
          if (!dragRef.current) return;
          setView((v) => ({
            ...v,
            x: dragRef.current!.ox + (e.clientX - dragRef.current!.px),
            y: dragRef.current!.oy + (e.clientY - dragRef.current!.py),
          }));
        }}
        onMouseUp={() => (dragRef.current = null)}
        onMouseLeave={() => {
          dragRef.current = null;
          setHoverId("");
        }}
      >
        <div className="canvas-coordinate">
          TRACE INVESTIGATION
          <span>单击研判 · 双击展开 · 右键更多操作 · 拖拽平移 · 滚轮缩放</span>
        </div>
        {loading && (
          <div className="trace-loading">
            <Loader2 size={18} className="spin" />
            正在构建溯源子图…
          </div>
        )}
        <svg
          className="trace-canvas-svg"
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          aria-label="溯源图谱画布"
          style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})`, transformOrigin: "center" }}
        >
          <defs>
            <pattern id="trace-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r=".7" fill="#28364e" />
            </pattern>
            {LAYERS.map((l) => (
              <marker
                key={l.key}
                id={`trace-arrow-${l.key}`}
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0 0L7 3.5L0 7" fill={l.color} opacity=".8" />
              </marker>
            ))}
          </defs>
          <rect width={layout.width} height={layout.height} fill="url(#trace-grid)" opacity=".35" />
          {LAYERS.map((l, i) => (
            <g key={l.key} opacity={layerVisible[l.key] ? 1 : 0.15}>
              <rect
                x={90 + i * 200 - 78}
                y={20}
                width={156}
                height={layout.height - 40}
                rx={12}
                fill={l.color}
                opacity={layerVisible[l.key] ? 0.05 : 0.02}
                stroke={l.color}
                strokeOpacity={layerVisible[l.key] ? 0.18 : 0.06}
              />
              <text
                x={90 + i * 200}
                y={44}
                textAnchor="middle"
                className="trace-layer-tag"
                fill={l.color}
              >
                {l.key} · {l.name}
              </text>
            </g>
          ))}
          {visibleEdges.map((e) => {
            const a = posMap.get(e.source);
            const b = posMap.get(e.target);
            if (!a || !b) return null;
            const source = nodeMap.get(e.source);
            const ra = TYPE_STYLE[source?.type ?? "tool"].size / 2 + 4;
            const t = nodeMap.get(e.target);
            const rb = TYPE_STYLE[t?.type ?? "tool"].size / 2 + 4;
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            const x1 = a.x + Math.cos(ang) * ra;
            const y1 = a.y + Math.sin(ang) * ra;
            const x2 = b.x - Math.cos(ang) * rb;
            const y2 = b.y - Math.sin(ang) * rb;
            const vis = edgeVisual(e);
            const mid = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 7 };
            return (
              <g key={e.id} opacity={vis.opacity}>
                <path
                  d={edgeCurve({ x: x1, y: y1 }, { x: x2, y: y2 })}
                  className={`trace-edge ${vis.cls} ${edgeStroke(e.strength)}`}
                  markerEnd={`url(#trace-arrow-${t?.layer})`}
                />
                {edgeLabelVisible(e.strength) && e.label && (
                  <g transform={`translate(${mid.x},${mid.y})`}>
                    <rect
                      x={-(e.label.length * 4.6 + 6)}
                      y={-8}
                      width={e.label.length * 9.2 + 12}
                      height={15}
                      rx={7}
                      className="trace-edge-label-bg"
                    />
                    <text textAnchor="middle" className="trace-edge-label">
                      {e.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {layout.positioned.map(({ node, x, y }) => {
            const st = TYPE_STYLE[node.type];
            const state = nodeVisualState(node.id);
            const isSel = selectedId === node.id;
            const expandable =
              (node.type === "related_ip" && node.expandable) ||
              node.type === "attacker" ||
              node.type === "family_cluster" ||
              node.type === "tool";
            return (
              <g
                key={node.id}
                className={`trace-node ${state} ${isSel ? "selected" : ""} ${freshIds.has(node.id) ? "fresh" : ""}`}
                transform={`translate(${x},${y})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.label} ${LAYERS.find((l) => l.key === node.layer)?.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setCtx(null);
                  onSelect(node);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  handleDblClick(node);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const menuW = 232;
                  const menuH = 360;
                  setCtx({
                    x: Math.min(e.clientX, window.innerWidth - menuW - 12),
                    y: Math.min(e.clientY, window.innerHeight - menuH - 12),
                    node,
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSelect(node);
                }}
                onMouseEnter={() => setHoverId(node.id)}
                onMouseLeave={() => setHoverId("")}
                style={{ "--nc": st.color } as React.CSSProperties}
              >
                {node.type === "focus_ip" && (
                  <circle r={st.size / 2 + 9} className="trace-halo" />
                )}
                {expandable && state !== "off-path" && (
                  <circle r={st.size / 2 + 5} className="trace-expand-ring" />
                )}
                {isSel && (
                  <circle r={st.size / 2 + 7} className="trace-select-ring" />
                )}
                <circle r={st.size / 2} className="trace-body" />
                <text
                  y={4}
                  textAnchor="middle"
                  className="trace-node-icon"
                  fill={st.color}
                >
                  {st.icon}
                </text>
                <text y={st.size / 2 + 17} textAnchor="middle" className="trace-node-label">
                  {node.label}
                </text>
                {subBadge(node) && (
                  <text y={st.size / 2 + 31} textAnchor="middle" className="trace-node-badge">
                    {subBadge(node)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {hoverNode && !ctx && (
          <div className="trace-tip" aria-hidden>
            <b>{hoverNode.label}</b>
            <span>{hoverNode.summary ?? hoverNode.detail ?? ""}</span>
            {hoverNode.geo && <small>{hoverNode.geo} · {hoverNode.asn ?? "-"}</small>}
          </div>
        )}
        <div className="trace-legend">
          <span>
            <i className="solid" />
            置信 ≥0.8
          </span>
          <span>
            <i className="dash" />
            ≥0.6
          </span>
          <span>
            <i className="dot" />
            {"<0.6"}
          </span>
          <span>标签阈值 0.25 · 金色为溯源路径</span>
          <span className="trace-hint">
            <Crosshair size={11} />
            双击可展开节点 · 右键查看全部操作
          </span>
        </div>
      </div>
      <div className="trace-pathbar">
        <span className="eyebrow">PATH TRACING</span>
        <strong>
          {selectedId
            ? nodeMap.get(selectedId)?.label
            : graph.verdict.ip}
        </strong>
        <div className="path-buttons">
          {(
            [
              ["up", "从哪来"],
              ["down", "到哪去"],
              ["both", "全链路"],
            ] as [TraceDirection, string][]
          ).map(([d, l]) => (
            <button
              key={d}
              className={traceDir === d ? "active" : ""}
              onClick={() => {
                onSelect(nodeMap.get(selectedId) ?? nodes[0]);
                onTrace(d);
              }}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      {ctx && (
        <>
          <div className="trace-ctx-backdrop" onClick={() => setCtx(null)} onContextMenu={(e) => { e.preventDefault(); setCtx(null); }} />
          <div
            className="trace-ctx-menu"
            style={{ left: ctx.x, top: ctx.y }}
            role="menu"
          >
            <header>
              <i style={{ background: TYPE_STYLE[ctx.node.type].color }} />
              {ctx.node.label}
              <small>{EDGE_KIND_LABELS[ctx.node.type] ?? ctx.node.type}</small>
            </header>
            {buildMenu(ctx.node).map((group) => (
              <div className="trace-ctx-group" key={group.title}>
                <h4>{group.title}</h4>
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    role="menuitem"
                    onClick={() => {
                      setCtx(null);
                      item.run();
                    }}
                  >
                    <span>{item.label}</span>
                    {item.hint && <small>{item.hint}</small>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
