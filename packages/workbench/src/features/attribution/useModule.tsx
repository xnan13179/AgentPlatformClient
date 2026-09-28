import "./styles.css";
import { ShieldCheck, Radar } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useStored } from "../../task/state/storage";
import TaskActivity from "../../workspace/TaskActivity";
import type {
  WorkspaceContext,
  WorkspaceModule,
} from "../../workspace/contracts";
import type { AttackView } from "./ui/AttackCanvas";
import AttackCanvas from "./ui/AttackCanvas";
import AttributionInspector from "./ui/AttributionInspector";
import TraceGraphCanvas, { type TraceDirection } from "./ui/TraceGraphCanvas";
import TraceInspector from "./ui/TraceInspector";
import { events } from "./model/data";
import {
  fetchSubgraph,
  expandIp,
  drillNode,
  traceSubgraph,
  type AssetHint,
  type FetchResult,
} from "./model/traceData";
import { mergeGraph, subtractBatch, upstreamEdges, downstreamEdges } from "./model/traceGraph";
import type {
  DrillKind,
  ExpandBatch,
  TraceNode,
  TraceSubgraph,
  TraceTimeRange,
} from "./model/traceTypes";
import { EDGE_KIND_LABELS, TYPE_STYLE } from "./model/traceTypes";

export function useAttributionModule(
  context: Pick<
    WorkspaceContext,
    | "taskId"
    | "job"
    | "navigate"
    | "openDetails"
    | "topology"
  >,
): WorkspaceModule {
  const id = context.taskId;
  const [rightView, setRightView] = useStored(
    id + ".analysis.rightView",
    "details",
  );
  const [workMode, setWorkMode] = useStored<"trace" | "replay">(
    id + ".trace.workMode",
    "trace",
  ),
    [attackView, setAttackView] = useStored<AttackView>(
      id + ".attackView",
      "chain",
    ),
    [cursor, setCursor] = useStored(id + ".cursor", 4),
    [playing, setPlaying] = useState(false),
    [eventId, setEventId] = useStored(id + ".eventId", events[4].id),
    [detailTab, setDetailTab] = useStored<"event" | "evidence" | "conclusion">(
      id + ".detailTab",
      "event",
    );

  // ---- 溯源图谱状态（演示数据驱动；fetchSubgraph/expandIp/drillNode
  // 已按 v2 API 形状封装，接服务端时仅替换 traceData.ts 实现即可） ----
  const [graph, setGraph] = useState<TraceSubgraph>(() => traceSubgraph);
  const [focusIp, setFocusIp] = useState(traceSubgraph.verdict.ip);
  const [timeRange, setTimeRange] = useState<TraceTimeRange>("all");
  const [loading, setLoading] = useState(false);
  const [traceError, setTraceError] = useState("");
  const [undoStack, setUndoStack] = useState<ExpandBatch[]>([]);
  const [freshIds, setFreshIds] = useState<ReadonlySet<string>>(new Set());
  const [auditLog, setAuditLog] = useState<
    { time: string; text: string; kind: "query" | "expand" | "drill" | "trace" }[]
  >([]);
  const seqRef = useRef(0);
  const [traceNodeId, setTraceNodeId] = useStored(
    id + ".trace.nodeId",
    traceSubgraph.focus_ip,
  );
  const [traceDir, setTraceDir] = useState<TraceDirection | null>(null);
  const event = events.find((e) => e.id === eventId) || events[0];
  const traceNode: TraceNode | null =
    graph.nodes.find((n) => n.id === traceNodeId) ??
    graph.nodes.find((n) => n.type === "focus_ip") ??
    null;

  // 拓扑资产 → 溯源候选（双向衔接之一：拓扑资产可直接发起研判）。
  const assets: AssetHint[] = context.topology.snapshot.nodes.map((n) => ({
    ip: n.ip,
    name: n.name,
    subnet: n.subnet,
    type: n.type,
    managed: n.managed,
    risk: n.risk,
    ports: n.ports,
    os: n.os,
  }));
  const assetByIp = new Map(assets.map((a) => [a.ip, a]));

  const log = (text: string, kind: "query" | "expand" | "drill" | "trace") =>
    setAuditLog((l) => [
      { time: new Date().toLocaleTimeString("zh-CN", { hour12: false }), text, kind },
      ...l,
    ].slice(0, 40));

  const selectTraceNode = (node: TraceNode) => {
    setTraceNodeId(node.id);
    context.openDetails();
  };

  const locateTopology = (ip: string) => {
    const node = context.topology.snapshot.nodes.find((n) => n.ip === ip);
    if (!node) return;
    context.topology.setSelected(node.id);
    context.topology.setEdge(null);
    context.navigate("topology");
  };

  const runQuery = async (ip: string, range: TraceTimeRange) => {
    setLoading(true);
    setTraceError("");
    try {
      const res = await fetchSubgraph(ip, range, assetByIp.get(ip));
      setGraph(res.subgraph);
      setFocusIp(ip);
      setUndoStack([]);
      setFreshIds(new Set());
      setTraceDir(null);
      setTraceNodeId(res.subgraph.focus_ip);
      log(
        `发起溯源：${ip}${assetByIp.has(ip) ? "（拓扑资产）" : ""} · ${range === "all" ? "全部时间" : range}`,
        "query",
      );
      context.openDetails();
    } catch (err) {
      setTraceError(
        err instanceof Error ? err.message : `查询 ${ip} 失败`,
      );
    } finally {
      setLoading(false);
    }
  };

  const mergeIntoGraph = (res: FetchResult, batchLabel: string) => {
    const before = new Set(graph.nodes.map((n) => n.id));
    const merged = mergeGraph(
      graph.nodes,
      graph.edges,
      res.addedNodes,
      res.addedEdges,
    );
    const addedIds = merged.nodes
      .filter((n) => !before.has(n.id))
      .map((n) => n.id);
    if (!addedIds.length) {
      setTraceError(`「${batchLabel}」没有可新增的关联。`);
      return;
    }
    const batch: ExpandBatch = {
      key: `batch-${seqRef.current++}`,
      label: batchLabel,
      nodeIds: addedIds,
      edgeIds: merged.edges
        .filter((e) => !graph.edges.some((ge) => ge.id === e.id))
        .map((e) => e.id),
    };
    setGraph({ ...graph, nodes: merged.nodes, edges: merged.edges });
    setUndoStack((s) => [...s, batch]);
    setFreshIds(new Set(addedIds));
    setTraceError("");
    log(`${batchLabel}：新增 ${addedIds.length} 节点`, "expand");
  };

  const handleExpandIp = async (node: TraceNode) => {
    setLoading(true);
    setTraceError("");
    try {
      const res = await expandIp(
        node.id.slice(3),
        new Set(graph.nodes.map((n) => n.id)),
      );
      mergeIntoGraph(res, `展开 ${node.label}`);
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : "展开失败");
    } finally {
      setLoading(false);
    }
  };

  const handleDrill = async (kind: DrillKind, node: TraceNode) => {
    setLoading(true);
    setTraceError("");
    try {
      const res = await drillNode(
        kind,
        node.id,
        new Set(graph.nodes.map((n) => n.id)),
      );
      mergeIntoGraph(res, kind === "group" ? `团伙成员 ${node.label}` : `样本 ${node.label}`);
      log(
        kind === "group"
          ? `下钻团伙成员：${node.label}`
          : `下钻工具样本：${node.label}`,
        "drill",
      );
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : "下钻失败");
    } finally {
      setLoading(false);
    }
  };

  const handleHop2 = async () => {
    const pending = graph.nodes.filter(
      (n) => n.type === "related_ip" && n.expandable,
    );
    if (!pending.length) {
      setTraceError("当前图中没有待展开的关联 IP。");
      return;
    }
    setLoading(true);
    setTraceError("");
    try {
      let cur = graph;
      const before = new Set(graph.nodes.map((n) => n.id));
      for (const n of pending) {
        const res = await expandIp(
          n.id.slice(3),
          new Set(cur.nodes.map((x) => x.id)),
        );
        const merged = mergeGraph(cur.nodes, cur.edges, res.addedNodes, res.addedEdges);
        cur = { ...cur, nodes: merged.nodes, edges: merged.edges };
      }
      const addedIds = cur.nodes
        .filter((n) => !before.has(n.id))
        .map((n) => n.id);
      if (addedIds.length) {
        setUndoStack((s) => [
          ...s,
          {
            key: `batch-${seqRef.current++}`,
            label: "二跳展开",
            nodeIds: addedIds,
            edgeIds: cur.edges
              .filter((e) => !graph.edges.some((ge) => ge.id === e.id))
              .map((e) => e.id),
          },
        ]);
        setFreshIds(new Set(addedIds));
      }
      setGraph(cur);
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : "二跳展开失败");
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = () => {
    const batch = undoStack[undoStack.length - 1];
    if (!batch) return;
    const { nodes, edges } = subtractBatch(graph.nodes, graph.edges, batch);
    setGraph({ ...graph, nodes, edges });
    setUndoStack((s) => s.slice(0, -1));
    setFreshIds(new Set());
  };

  useEffect(() => {
    if (workMode !== "trace") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setCursor((c) => Math.min(c + 1, events.length - 1)),
      1700,
    );
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    setEventId(events[cursor].id);
    if (cursor === events.length - 1) setPlaying(false);
  }, [cursor]);
  const details =
    workMode === "trace" ? (
      <TraceInspector
        subgraph={graph}
        node={traceNode}
        onHop={selectTraceNode}
        onNavigateDeployment={() => {
          context.navigate("deployment");
          log("跳转蜜点部署落实处置", "trace");
        }}
      />
    ) : (
      <AttributionInspector
        event={event}
        detailTab={detailTab}
        setDetailTab={setDetailTab}
      />
    );
  const traceLog = (dir: TraceDirection, node: TraceNode) => {
    const label = dir === "up" ? "追溯上游" : dir === "down" ? "追踪下游" : "双向全链路";
    log(`${label}：${node.label}`, "trace");
  };
  const riskAssets = assets.filter((a) => a.risk);
  const risk =
    workMode === "trace" && traceNode ? (
      <>
        <div className="insight-card">
          <h3>{graph.verdict.ip} · 风险研判</h3>
          <p>{graph.verdict.conclusion}</p>
        </div>
        <div className="detail-section">
          <h3>意图置信</h3>
          {graph.verdict.intent_categories.length ? (
            graph.verdict.intent_categories.map((c) => (
              <div className="trace-intent-row" key={c.id}>
                <span style={{ color: c.color }}>{c.label}</span>
                <div className="trace-confidence">
                  <i style={{ width: `${c.confidence * 100}%`, background: c.color }} />
                </div>
                <small>{(c.confidence * 100).toFixed(0)}%</small>
              </div>
            ))
          ) : (
            <p className="support">暂无意图判定（证据待接入）。</p>
          )}
          <h3>处置建议</h3>
          <div className="trace-dispose-card">
            <b>{graph.verdict.action.label}</b>
            <p>{graph.verdict.action.detail}</p>
            <button
              className="trace-deploy-link"
              onClick={() => {
                context.navigate("deployment");
                log("跳转蜜点部署落实处置", "trace");
              }}
            >
              <Radar size={12} />
              去蜜点部署落实
            </button>
          </div>
          {riskAssets.length > 0 && (
            <>
              <h3>拓扑侧风险资产</h3>
              {riskAssets.slice(0, 6).map((a) => (
                <button
                  className="trace-hop"
                  key={a.ip}
                  onClick={() => locateTopology(a.ip)}
                  title="在网络拓扑中定位"
                >
                  <i style={{ background: "#ef4444" }} />
                  <span>{a.ip}</span>
                  <small>{a.name} · 点击定位</small>
                </button>
              ))}
            </>
          )}
        </div>
      </>
    ) : (
      <>
        <div className="insight-card">
          <h3>{event.title}</h3>
          <p>{event.conclusion}</p>
        </div>
        <div className="detail-section">
          <h3>支持依据</h3>
          {event.supports.map((t) => (
            <p className="support" key={t}>
              {t}
            </p>
          ))}
          <h3>待核实</h3>
          {event.against.map((t) => (
            <p className="uncertainty" key={t}>
              {t}
            </p>
          ))}
        </div>
      </>
    );
  const up = traceNode ? upstreamEdges(graph.edges, traceNode.id) : [];
  const down = traceNode ? downstreamEdges(graph.edges, traceNode.id) : [];
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const connections =
    workMode === "trace" && traceNode ? (
      <>
        <div className="kv-list">
          {[
            ["研判对象", graph.verdict.ip],
            ["选中节点", traceNode.label],
            ["节点类型", traceNode.type],
            ["归属", traceNode.geo ?? "-"],
            ["风险", traceNode.risk_score ? String(traceNode.risk_score) : "-"],
            ["图谱规模", `${graph.nodes.length} 节点 / ${graph.edges.length} 边`],
          ].map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="detail-section">
          <h3>上游来源（{up.length}）</h3>
          {up.length ? (
            up.map((e) => {
              const peer = nodeById.get(e.source);
              if (!peer) return null;
              return (
                <button className="trace-hop" key={e.id} onClick={() => selectTraceNode(peer)}>
                  <i style={{ background: TYPE_STYLE[peer.type].color }} />
                  <span>{peer.label}</span>
                  <small>{e.label ?? EDGE_KIND_LABELS[e.kind] ?? e.kind}</small>
                </button>
              );
            })
          ) : (
            <p className="support">无上游关联。</p>
          )}
          <h3>下游去向（{down.length}）</h3>
          {down.length ? (
            down.map((e) => {
              const peer = nodeById.get(e.target);
              if (!peer) return null;
              return (
                <button className="trace-hop" key={e.id} onClick={() => selectTraceNode(peer)}>
                  <i style={{ background: TYPE_STYLE[peer.type].color }} />
                  <span>{peer.label}</span>
                  <small>{e.label ?? EDGE_KIND_LABELS[e.kind] ?? e.kind}</small>
                </button>
              );
            })
          ) : (
            <p className="support">无下游关联。</p>
          )}
        </div>
        {graph.verdict.tools.map((t) => (
          <details className="evidence-card" key={t.id} open>
            <summary>
              <span>{t.label}</span>
              {t.category}
            </summary>
            <p>命中 {t.usage_count} 次，来自 SSH banner 与行为侧指纹。</p>
          </details>
        ))}
      </>
    ) : (
      <>
        <div className="kv-list">
          {[
            ["来源", event.source],
            ["目标", event.target],
            ["账户", event.account],
            ["协议", event.protocol],
            ["技术", event.technique],
          ].map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
        {event.evidence.map((e) => (
          <details className="evidence-card" key={e.id} open>
            <summary>
              {e.id} · {e.kind}
            </summary>
            <p>{e.summary}</p>
            <pre>{e.raw}</pre>
          </details>
        ))}
      </>
    );
  return {
    id: "analysis",
    title: "归因分析",
    eyebrow: "THREAT INVESTIGATION",
    summary: "溯源图谱研判 · 沿证据还原攻击链",
    inspectorTitle: "调查上下文",
    detailLabel: "研判",
    footer: "关联事件，追溯攻击路径",
    footerHint: "查询 IP 溯源 · 双击展开关联 · 右键查看全部操作",
    rightView,
    setRightView,
    heading: (
      <span className="case-badge">
        <ShieldCheck size={17} />
        {workMode === "trace" ? (
          <>
            {`研判对象 ${graph.verdict.ip} · 风险 ${graph.verdict.risk_score}`}
            {riskAssets.length > 0 && (
              <button
                className="trace-asset-chip"
                title="拓扑侧标记的风险资产，点击直接溯源"
                onClick={() => runQuery(riskAssets[0].ip, timeRange)}
              >
                <Radar size={12} />
                {riskAssets.length} 台风险资产待研判
              </button>
            )}
          </>
        ) : (
          "证据驱动 · 身份未定"
        )}
      </span>
    ),
    workspace: (
      <div className="trace-workspace">
        <div className="work-mode-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={workMode === "trace"}
            className={workMode === "trace" ? "active" : ""}
            onClick={() => setWorkMode("trace")}
          >
            溯源图谱
          </button>
          <button
            role="tab"
            aria-selected={workMode === "replay"}
            className={workMode === "replay" ? "active" : ""}
            onClick={() => {
              setWorkMode("replay");
              setPlaying(false);
            }}
          >
            攻击链回放
          </button>
        </div>
        {workMode === "trace" ? (
          <TraceGraphCanvas
            graph={graph}
            selectedId={traceNode?.id ?? ""}
            onSelect={selectTraceNode}
            traceDir={traceDir}
            onTrace={(dir) => {
              setTraceDir(dir);
              if (traceNode) traceLog(dir, traceNode);
            }}
            onClearTrace={() => setTraceDir(null)}
            loading={loading}
            focusIp={focusIp}
            onQuery={(ip) => runQuery(ip, timeRange)}
            timeRange={timeRange}
            onTimeRange={(range) => {
              setTimeRange(range);
              runQuery(focusIp, range);
            }}
            onExpandIp={handleExpandIp}
            onDrill={handleDrill}
            onUndo={handleUndo}
            canUndo={undoStack.length > 0}
            onHop2={handleHop2}
            freshIds={freshIds}
            assets={assets}
            onLocateTopology={locateTopology}
          />
        ) : (
          <AttackCanvas
            view={attackView}
            setView={setAttackView}
            cursor={cursor}
            setCursor={setCursor}
            playing={playing}
            setPlaying={setPlaying}
            selected={eventId}
            onSelect={(e) => {
              setEventId(e.id);
              context.openDetails();
            }}
          />
        )}
        {workMode === "trace" && traceError && (
          <div className="trace-error" role="alert">
            {traceError}
            <button onClick={() => setTraceError("")}>知道了</button>
          </div>
        )}
      </div>
    ),
    inspector:
      rightView === "details" ? (
        details
      ) : rightView === "activity" ? (
        workMode === "trace" ? (
          <div className="detail-section">
            <h3>研判日志</h3>
            {auditLog.length ? (
              auditLog.map((entry, i) => (
                <div className="trace-audit-row" key={i} data-kind={entry.kind}>
                  <small>{entry.time}</small>
                  <span>{entry.text}</span>
                </div>
              ))
            ) : (
              <p className="support">暂无研判操作记录。查询 IP、展开关联或做路径溯源后会在此留痕。</p>
            )}
            {undoStack.length > 0 && (
              <>
                <h3>展开批次（可撤销）</h3>
                {undoStack.map((b) => (
                  <div className="trace-audit-row" data-kind="expand" key={b.key}>
                    <small>{b.nodeIds.length} 节点</small>
                    <span>{b.label}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        ) : (
          <TaskActivity job={context.job} />
        )
      ) : rightView === "risk" ? (
        risk
      ) : (
        connections
      ),
    onDeactivate: () => {
      setPlaying(false);
      setTraceDir(null);
    },
    assistant: {
      label: workMode === "trace" ? `研判 ${graph.verdict.ip}` : event.title,
      suggestions: ["全链路溯源", "解释当前事件", "播放攻击链"],
      context: {
        type: "合成演示案例",
        event,
        visibleEvents: events
          .slice(0, cursor + 1)
          .map((e) => ({ title: e.title, time: e.time, status: e.status })),
      },
      reply: () =>
        workMode === "trace"
          ? `研判对象：${graph.verdict.ip}。\n${graph.verdict.conclusion}\n意图：${graph.verdict.intent_categories
            .map((c) => `${c.label}(${(c.confidence * 100).toFixed(0)}%)`)
            .join("、")}。\n当前选中：${traceNode?.label ?? "-"}。`
          : `当前事件：${event.title}。\n${event.conclusion}\n支持证据：${event.evidence.map((e) => e.id).join("、") || "无"}。\n不确定性：${event.against.join("；")}\n无法识别攻击者组织。`,
      actions: [
        {
          id: "analysis.trace",
          matches: (text) => /溯源|图谱|路径|全链路/.test(text),
          run: () => {
            context.navigate("analysis");
            setWorkMode("trace");
            setTraceNodeId(graph.focus_ip);
            setTraceDir("both");
            return "已在溯源图谱中对研判对象执行全链路高亮，金色为证据路径。";
          },
        },
        {
          id: "analysis.play",
          matches: (text) => /回放|播放|攻击链/.test(text),
          run: () => {
            context.navigate("analysis");
            setWorkMode("replay");
            setCursor(0);
            setPlaying(true);
            return "开始回放虚构演示案例。动画只展示事件顺序，不证明因果。";
          },
        },
      ],
    },
    // 跨模块命令：其他模块（网络拓扑/蜜点部署）可调用 analysis.trace 发起溯源。
    commands: {
      "analysis.trace": (ip) => {
        setWorkMode("trace");
        void runQuery(ip.trim(), timeRange);
      },
    },
    // 研判结论并入体检报告（topologyReport 的 extraSections）。
    reportSections:
      workMode === "trace"
        ? [
            "",
            "## 归因研判（演示数据）",
            "研判对象：" + graph.verdict.ip + "（" + graph.verdict.identity + "）",
            "风险：" + graph.verdict.risk_hint + " " + graph.verdict.risk_score,
            "结论：" + graph.verdict.conclusion,
            ...(graph.verdict.intent_categories.length
              ? [
                  "意图：" +
                    graph.verdict.intent_categories
                      .map((c) => `${c.label}(${(c.confidence * 100).toFixed(0)}%)`)
                      .join("、"),
                ]
              : []),
            "图谱规模：" + graph.nodes.length + " 节点 / " + graph.edges.length + " 关联",
            "处置：" + graph.verdict.action.label + " — " + graph.verdict.action.detail,
          ]
        : [],
  };
}
