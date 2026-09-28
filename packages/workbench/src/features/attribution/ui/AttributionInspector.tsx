import { Sparkles } from "lucide-react";
import type { AttackEvent } from "../../../types";
export default function AttributionInspector({
  event,
  detailTab,
  setDetailTab,
}: {
  event: AttackEvent;
  detailTab: "event" | "evidence" | "conclusion";
  setDetailTab: (tab: "event" | "evidence" | "conclusion") => void;
}) {
  return (
    <>
      <div className="detail-tabs">
        {(
          [
            ["event", "事件详情"],
            ["evidence", "证据链"],
            ["conclusion", "归因结论"],
          ] as const
        ).map(([t, l]) => (
          <button
            className={detailTab === t ? "active" : ""}
            key={t}
            onClick={() => setDetailTab(t)}
          >
            {l}
          </button>
        ))}
      </div>
      <span className={"event-status " + event.status}>
        {event.status === "confirmed"
          ? "样例观测确认"
          : event.status === "inferred"
            ? "待验证推断"
            : event.status === "honeypot"
              ? "蜜点采集证据"
              : "尚缺证据"}
      </span>
      <h2>{event.title}</h2>
      <p className="detail-subtitle">{event.time} · SW-2026-009</p>
      {detailTab === "event" ? (
        <>
          <div className="kv-list">
            {[
              ["来源 IP", event.source],
              ["目标资产", event.target],
              ["攻击技术", event.technique],
              ["协议", event.protocol],
              ["关联账户", event.account],
            ].map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="insight-card">
            <Sparkles size={16} />
            <h3>当前判断</h3>
            <p>{event.conclusion}</p>
          </div>
          <button
            className="wide-button"
            onClick={() => setDetailTab("evidence")}
          >
            查看 {event.evidence.length} 条原始证据 →
          </button>
        </>
      ) : detailTab === "evidence" ? (
        <>
          <p className="detail-description">
            展开记录查看事件摘要、原始日志与证据编号。
          </p>
          {event.evidence.length ? (
            event.evidence.map((ev) => (
              <details className="evidence-card" key={ev.id} open>
                <summary>
                  <span>{ev.id}</span>
                  {ev.kind}
                </summary>
                <p>{ev.summary}</p>
                <pre>{ev.raw}</pre>
              </details>
            ))
          ) : (
            <div className="empty-evidence">
              暂无可引用证据，不生成虚构日志。
            </div>
          )}
          <div className="detail-section">
            <h3>尚未获得</h3>
            <p>原始 PCAP、文件 Hash、IOC 查询结果及可靠组织情报。</p>
          </div>
        </>
      ) : (
        <>
          <div className="attribution-verdict">
            <span>攻击者 / 组织</span>
            <strong>无法确定</strong>
            <small>置信度：证据不足，不给出数值</small>
          </div>
          <div className="detail-section">
            <h3>支持证据</h3>
            {event.supports.length ? (
              event.supports.map((t) => (
                <p className="support" key={t}>
                  ＋ {t}
                </p>
              ))
            ) : (
              <p>无支持证据。</p>
            )}
          </div>
          <div className="detail-section">
            <h3>反对证据与不确定性</h3>
            {event.against.map((t) => (
              <p className="uncertainty" key={t}>
                － {t}
              </p>
            ))}
          </div>
          <div className="kv-list">
            <div>
              <span>使用工具</span>
              <b>
                {event.id === "honeypot"
                  ? "记录到 Shell 命令，工具家族未知"
                  : "未知"}
              </b>
            </div>
            <div>
              <span>TTP 特征</span>
              <b>{event.technique}</b>
            </div>
            <div>
              <span>历史相似度</span>
              <b>未接入历史事件库</b>
            </div>
          </div>
        </>
      )}
    </>
  );
}
