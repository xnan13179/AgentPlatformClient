import { GitBranch, Hexagon, Network, Sparkles } from "lucide-react";
import type { WorkspaceContext } from "../../../workspace/contracts";
import { zoneName } from "../model/data";
export default function TopologyInspector({
  context,
  setRightView,
  onDeploy,
}: {
  context: WorkspaceContext;
  setRightView: (view: string) => void;
  onDeploy?: (id: string) => void;
}) {
  const { snapshot, edge, setEdge } = context.topology;
  const { current } = context;
  return edge ? (
    <>
      <div className="detail-emblem">
        <GitBranch size={27} />
      </div>
      <h2>连接证据</h2>
      <p className="detail-subtitle">
        {edge.source} → {edge.target}
      </p>
      <div className="preview-banner">
        {edge.kind === "physical"
          ? "邻居观测"
          : edge.kind === "inferred"
            ? "推测可达 · 非物理直连"
            : "通信观测 · 不代表攻击"}
      </div>
      {edge.evidence.map((ev, i) => (
        <div className="evidence-card" key={i}>
          <h3>
            {ev.source} · {ev.ref}
          </h3>
          <p>{ev.detail}</p>
          <small>{ev.time}</small>
        </div>
      ))}
      <button className="wide-button" onClick={() => setEdge(null)}>
        返回资产详情
      </button>
    </>
  ) : (
    <>
      <div className="detail-emblem">
        <Network size={28} />
      </div>
      <h2>{current.name}</h2>
      <p className="detail-subtitle mono">{current.ip}</p>
      <div className="asset-tags">
        <span>{current.managed ? "已纳管" : "未纳管"}</span>
        <span>{current.type === "unknown" ? "类型未知" : current.type}</span>
      </div>
      <div className="kv-list">
        {[
          ["网络分区", zoneName(current.subnet, snapshot.demo)],
          ["子网", current.subnet],
          ["MAC 地址", current.mac || "未提供"],
          ["系统", current.os],
          ["观测时间", snapshot.collectedAt],
          [
            "关联连接",
            String(
              snapshot.edges.filter(
                (e) => e.source === current.id || e.target === current.id,
              ).length,
            ),
          ],
          ["业务端口", current.ports.join(" / ") || "未提供"],
          ["风险标记", current.risk ? "待核实" : "未标记"],
          ["数据来源", context.sourceLabel],
        ].map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <button
        className="primary wide-button"
        onClick={() => {
          context.ask("这个节点有哪些服务、连接和风险？");
        }}
      >
        <Sparkles size={15} />
        询问 AI：这个节点
      </button>
      <div className="detail-section">
        <h3>关联证据</h3>
        {snapshot.edges
          .filter((e) => e.source === current.id || e.target === current.id)
          .map((e) => (
            <button
              className="evidence-link"
              key={e.id}
              onClick={() => {
                setEdge(e);
                setRightView("details");
              }}
            >
              {e.evidence[0]?.source}
              <span>{e.source === current.id ? e.target : e.source} ↗</span>
            </button>
          ))}
      </div>
      {onDeploy && (
        <button className="wide-button" onClick={() => onDeploy(current.id)}>
          <Hexagon size={15} />
          在此配置蜜点
        </button>
      )}
      <div className="insight-card">
        <Sparkles size={16} />
        <h3>证据驱动</h3>
        <p>风险标记需要复核；没有风险标记不代表主机安全。</p>
      </div>
    </>
  );
}
