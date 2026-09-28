import { Bot, Fingerprint, Globe, ShieldAlert, Waves } from "lucide-react";
import type { ReactElement } from "react";
import { downstreamEdges, upstreamEdges } from "../model/traceGraph";
import {
  EDGE_KIND_LABELS,
  RISK_LABEL,
  TYPE_STYLE,
  type TraceNode,
  type TraceSubgraph,
} from "../model/traceTypes";

// 意图 → ATT&CK 战术映射（演示静态表；服务端就绪后由
// GET /api/attack/matrix 提供完整矩阵替换）。
const ATTACK_MATRIX: Record<string, string> = {
  steal: "TA0010 数据外泄",
  brute: "T1110 暴力破解",
  recon: "TA0043 侦察",
  lateral: "TA0008 横向移动",
  probe: "TA0043 侦察",
};

function EdgeList({
  title,
  list,
  onHop,
}: {
  title: string;
  list: { label?: string; kind: string; peer: TraceNode }[];
  onHop: (n: TraceNode) => void;
}) {
  if (!list.length) return null;
  return (
    <div className="detail-section">
      <h3>{title}</h3>
      {list.map((e, i) => (
        <button className="trace-hop" key={i} onClick={() => onHop(e.peer)}>
          <i style={{ background: TYPE_STYLE[e.peer.type].color }} />
          <span>{e.peer.label}</span>
          <small>{e.label ?? EDGE_KIND_LABELS[e.kind] ?? e.kind}</small>
        </button>
      ))}
    </div>
  );
}

export default function TraceInspector({
  subgraph,
  node,
  onHop,
  onNavigateDeployment,
}: {
  subgraph: TraceSubgraph;
  node: TraceNode | null;
  onHop: (n: TraceNode) => void;
  onNavigateDeployment?: () => void;
}) {
  const v = subgraph.verdict;
  const nodesById = new Map(subgraph.nodes.map((n) => [n.id, n]));
  const focus = node?.type === "focus_ip" || !node;
  const kv = (rows: [string, string | undefined][]) => (
    <div className="kv-list">
      {rows
        .filter(([, val]) => val !== undefined && val !== "")
        .map(([k, val]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{val}</b>
          </div>
        ))}
    </div>
  );

  return (
    <>
      <div className="trace-verdict">
        <div className="trace-verdict-head">
          <span className="trace-risk" data-level={v.risk_level}>
            {v.risk_hint} · {v.risk_score}
          </span>
          <span className="trace-identity">
            <Bot size={13} />
            {v.identity}
          </span>
        </div>
        <h2>{focus ? v.ip : node!.label}</h2>
        <p className="detail-subtitle">
          {focus ? "研判对象 · 溯源结论" : "关联节点情报"}
        </p>
        <p className="trace-conclusion">
          {focus
            ? v.conclusion
            : (node!.summary ?? node!.detail ?? "暂无该节点的摘要情报。")}
        </p>
        {focus && (
          <div className="trace-metrics">
            {[
              ["风险", v.risk_score],
              ["会话", v.activity.session_count],
              ["证据", v.activity.evidence_count],
              ["家族", v.family ? v.family.member_count : "-"],
              ["意图", v.intent_categories.length],
            ].map(([k, val]) => (
              <div key={String(k)}>
                <small>{k}</small>
                <b>{val}</b>
              </div>
            ))}
          </div>
        )}
        {focus && (
          <div className="trace-intent-chips">
            {v.intent_categories.map((c) => (
              <span key={c.id} style={{ "--cc": c.color } as React.CSSProperties}>
                {c.label} · {(c.confidence * 100).toFixed(0)}%
              </span>
            ))}
          </div>
        )}
      </div>

      {focus ? (
        <>
          <div className="detail-section">
            <h3>意图推断</h3>
            {v.intent_categories.map((c) => (
              <div className="trace-intent-row" key={c.id}>
                <span style={{ color: c.color }}>{c.label}</span>
                <div className="trace-confidence">
                  <i style={{ width: `${c.confidence * 100}%`, background: c.color }} />
                </div>
                {ATTACK_MATRIX[c.id] && (
                  <em className="trace-attack-badge">
                    ATT&CK {ATTACK_MATRIX[c.id]}
                  </em>
                )}
                {c.evidence_bits.map((b, j) => (
                  <small key={j}>· {b}</small>
                ))}
              </div>
            ))}
          </div>
          <div className="detail-section">
            <h3>工具链</h3>
            <div className="trace-tools-list">
              {v.tools.map((t) => (
                <div key={t.id}>
                  <b>{t.label}</b>
                  <span>
                    {t.category} · {t.usage_count} 次
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="detail-section">
            <h3>来源与归属</h3>
            {kv([
              ["归属地", v.from.geo],
              ["ASN", v.from.asn],
              ["代理", v.from.proxy_types.join("、")],
              ["真实源候选", v.from.origin_ip_candidates.join("、")],
            ])}
          </div>
          <div className="detail-section">
            <h3>家族归并</h3>
            {v.family ? (
              kv([
                ["家族", v.family.label],
                ["成员数", String(v.family.member_count)],
                ["置信度", v.family.confidence.toFixed(2)],
              ])
            ) : (
              <p>未归并到家族。</p>
            )}
          </div>
          <div className="detail-section">
            <h3>处置建议</h3>
            <p className="support">
              <ShieldAlert size={13} /> {v.action.label}（{v.action.level === "high" ? "高优先" : "常规"}）
            </p>
            <p>{v.action.detail}</p>
            {onNavigateDeployment && (
              <button className="trace-deploy-link" onClick={onNavigateDeployment}>
                去蜜点部署落实 →
              </button>
            )}
          </div>
          <div className="detail-section">
            <h3>活动窗口</h3>
            {kv([
              ["首次出现", v.activity.first_seen],
              ["最近活跃", v.activity.last_seen],
              ["会话数", String(v.activity.session_count)],
            ])}
          </div>
        </>
      ) : (
        <NodeIntelligence
          node={node!}
          subgraph={subgraph}
          nodesById={nodesById}
          onHop={onHop}
          kv={kv}
        />
      )}
    </>
  );
}

function NodeIntelligence({
  node,
  subgraph,
  nodesById,
  onHop,
  kv,
}: {
  node: TraceNode;
  subgraph: TraceSubgraph;
  nodesById: Map<string, TraceNode>;
  onHop: (n: TraceNode) => void;
  kv: (rows: [string, string | undefined][]) => ReactElement;
}) {
  const up = upstreamEdges(subgraph.edges, node.id)
    .map((e) => ({ ...e, peer: nodesById.get(e.source)! }))
    .filter((e) => e.peer);
  const down = downstreamEdges(subgraph.edges, node.id)
    .map((e) => ({ ...e, peer: nodesById.get(e.target)! }))
    .filter((e) => e.peer);

  return (
    <>
      <EdgeList title="从哪来 · 上游" list={up.slice(0, 6)} onHop={onHop} />
      {isIpLike(node) && (
        <>
          <div className="detail-section">
            <h3>
              <Fingerprint size={13} /> 它是谁
            </h3>
            {kv([
              ["归属地", node.geo],
              ["ASN", node.asn],
              ["身份", node.identity],
              ["风险", node.risk_score ? `${node.risk_score} · ${RISK_LABEL[node.risk_level ?? "low"]}` : undefined],
              ["家族", node.family_label ?? node.family],
            ])}
          </div>
          <div className="detail-section">
            <h3>
              <Globe size={13} /> 代理 / 出口检测
            </h3>
            {kv([
              ["是否代理", node.is_proxy === undefined ? undefined : node.is_proxy ? "是" : "未检出"],
              ["代理类型", node.proxy_types?.join("、")],
              ["真实源", node.origin_ip],
            ])}
            {node.is_proxy && (
              <p className="uncertainty">检出代理行为，建议结合出口节点联合研判。</p>
            )}
          </div>
        </>
      )}
      {(node.type === "attacker" || node.type === "family_cluster") && (
        <div className="detail-section">
          <h3>
            <Waves size={13} /> 团伙画像
          </h3>
          {kv([
            ["成员规模", node.member_count ? `${node.member_count} IP` : undefined],
            ["会话总数", node.session_count ? String(node.session_count) : undefined],
            ["浏览器", node.browser],
            ["操作系统", node.os],
            ["活跃起点", node.first_seen],
            ["最近活跃", node.last_seen],
          ])}
          {node.detail && <p>{node.detail}</p>}
        </div>
      )}
      {node.type === "tool" && (
        <div className="detail-section">
          <h3>工具指纹</h3>
          {kv([
            ["工具", node.tool_label],
            ["命中次数", node.usage_count ? String(node.usage_count) : undefined],
          ])}
          {node.detail && <p>{node.detail}</p>}
        </div>
      )}
      {node.type === "intent" && (
        <div className="detail-section">
          <h3>意图判定</h3>
          {node.detail && <p className="support">{node.detail}</p>}
          {(node.evidence_bits ?? []).map((b, i) => (
            <p key={i} className="support">
              ＋ {b}
            </p>
          ))}
        </div>
      )}
      {node.type.startsWith("evidence") && (
        <div className="detail-section">
          <h3>证据明细</h3>
          {kv([["规模", node.total ? `${node.total} 条` : undefined]])}
          {(node.evidence_bits ?? []).map((b, i) => (
            <p key={i} className="support">
              ＋ {b}
            </p>
          ))}
        </div>
      )}
      {node.type === "credential" && (
        <div className="detail-section">
          <h3>爆破凭据</h3>
          {kv([
            ["尝试次数", node.attempts ? String(node.attempts) : undefined],
          ])}
          {node.detail && <p>{node.detail}</p>}
        </div>
      )}
      {node.type === "action" && (
        <div className="detail-section">
          <h3>处置动作</h3>
          {node.detail && <p className="support">{node.detail}</p>}
          {node.level && <p>优先级：{node.level === "high" ? "高" : "常规"}</p>}
        </div>
      )}
      <EdgeList title="到哪去 · 下游" list={down.slice(0, 6)} onHop={onHop} />
      {node.summary && (
        <div className="detail-section">
          <h3>情报摘要</h3>
          <p>{node.summary}</p>
        </div>
      )}
    </>
  );
}

function isIpLike(node: TraceNode): boolean {
  return [
    "focus_ip",
    "controlled_ip",
    "family_member",
    "related_ip",
    "tool_peer",
  ].includes(node.type);
}
