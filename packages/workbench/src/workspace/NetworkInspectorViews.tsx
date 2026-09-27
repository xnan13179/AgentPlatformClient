import type { Asset, Edge, Snapshot } from "../types";
import { zoneName } from "./networkLabels";
export default function NetworkInspectorViews({
  view,
  snapshot,
  current,
  markerCount,
  onEdge,
  onSelect,
}: {
  view: string;
  snapshot: Snapshot;
  current: Asset;
  markerCount?: number;
  onEdge: (edge: Edge) => void;
  onSelect: (id: string) => void;
}) {
  const links = snapshot.edges.filter(
    (e) => e.source === current.id || e.target === current.id,
  );
  if (view === "risk")
    return (
      <>
        <span className="eyebrow">RISK REVIEW</span>
        <h2>风险与检查缺口</h2>
        <div className="risk-summary">
          <strong>
            {current.risk ? "存在待核实风险标记" : "未记录风险标记"}
          </strong>
          <p>
            {current.name} · {current.ip}
          </p>
        </div>
        <div className="detail-section">
          <h3>已记录暴露面</h3>
          <div className="service-chips">
            {current.ports.length ? (
              current.ports.map((port) => <span key={port}>端口 {port}</span>)
            ) : (
              <p>暂无端口记录</p>
            )}
          </div>
        </div>
        <div className="review-check">
          <span>漏洞验证</span>
          <b>未执行</b>
        </div>
        <div className="review-check">
          <span>服务版本</span>
          <b>未提供</b>
        </div>
        <div className="review-check">
          <span>主机纳管</span>
          <b>{current.managed ? "已纳管" : "未纳管"}</b>
        </div>
        {markerCount !== undefined && (
          <div className="review-check">
            <span>诱饵覆盖</span>
            <b>{markerCount} 个模拟实例</b>
          </div>
        )}
        <div className="detail-section">
          <h3>下一步检查</h3>
          <p>
            补充服务版本与配置检查结果，再验证风险标记。端口开放本身不能证明存在漏洞。
          </p>
          <h3>全网待核实资产</h3>
          {snapshot.nodes
            .filter((n) => n.risk)
            .map((n) => (
              <button
                className="evidence-link"
                key={n.id}
                onClick={() => onSelect(n.id)}
              >
                {n.name}
                <span>{n.ip}</span>
              </button>
            ))}
        </div>
        <div className="detail-section">
          <h3>观测数据缺口</h3>
          {snapshot.warnings.length ? (
            snapshot.warnings.map((w, i) => <p key={i}>{w}</p>)
          ) : (
            <p>导入格式未报告缺口；不代表检查范围完整。</p>
          )}
        </div>
      </>
    );
  return (
    <>
      <span className="eyebrow">RELATIONSHIP EVIDENCE</span>
      <h2>连接与邻居</h2>
      <p className="detail-subtitle">
        {current.name} · {zoneName(current.subnet, snapshot.demo)}
      </p>
      <div className="inspector-stats">
        <div>
          <strong>{links.length}</strong>
          <small>关联连接</small>
        </div>
        <div>
          <strong>
            {
              new Set(links.flatMap((e) => e.evidence.map((v) => v.source)))
                .size
            }
          </strong>
          <small>观测来源</small>
        </div>
      </div>
      {links.map((e) => {
        const peer = snapshot.nodes.find(
          (n) => n.id === (e.source === current.id ? e.target : e.source),
        );
        return (
          <button
            className="relationship-card"
            key={e.id}
            onClick={() => onEdge(e)}
          >
            <span>
              {peer?.name || "未知资产"}
              <small>{peer?.ip || "IP 未提供"}</small>
            </span>
            <b>
              {e.kind === "physical"
                ? "邻居连接"
                : e.kind === "inferred"
                  ? "推测可达"
                  : "通信观测"}
            </b>
            <small>
              {e.evidence.length} 条依据 ·{" "}
              {e.evidence.map((v) => v.source).join(" / ")}
            </small>
          </button>
        );
      })}
      {!links.length && (
        <p className="detail-description">
          暂无连接观测。不会仅凭同一网段推定连接。
        </p>
      )}
    </>
  );
}
