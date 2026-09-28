import type { Snapshot } from "../../../../contracts/src/network";
import { useState } from "react";
import type { ExecutionPlan } from "../../../../contracts/src/execution";
import type { ServerRun } from "../../../../contracts/src/server-run";
import { describeProgress } from "./task-progress.mjs";
import "./task-progress.css";
const labels: Record<string, string> = {
  pending: "待执行",
  running: "进行中",
  waiting_manual: "需要补充",
  completed: "已结束",
  reported: "人工提交",
  reused: "复用结果",
  skipped: "已跳过",
  failed: "失败",
};
export default function TaskProgress({
  plan,
  run = null,
  onManage,
  onResolve,
  sample,
  initiallyOpen = true,
}: {
  initiallyOpen?: boolean;
  sample?: Snapshot;
  onResolve?: (id: string) => void;
  plan: ExecutionPlan;
  run?: ServerRun | null;
  onManage?: () => void;
}) {
  const [expanded, setExpanded] = useState(initiallyOpen);
  const [follow, setFollow] = useState(true),
    [selected, setSelected] = useState("");
  const steps = describeProgress(plan, run, sample),
    current = steps.find((s) =>
      ["running", "waiting_manual", "failed"].includes(s.status),
    );
  const active = follow ? current?.id || steps.at(-1)?.id : selected;
  const batches = run?.topology?.batches || [];
  return (
    <details
      className="task-progress"
      open={expanded}
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>
        任务过程 · {plan.executor === "demo" ? "演示数据" : "实际执行"} ·{" "}
        {
          steps.filter((s) =>
            ["completed", "reported", "reused", "skipped"].includes(s.status),
          ).length
        }{" "}
        / {steps.length} 步已结束
      </summary>
      <div className="progress-toolbar">
        <span role="status">
          {plan.status === "paused"
            ? "已暂停 · 已有记录保留"
            : plan.status === "cancelled"
              ? "已取消 · 已有记录保留"
              : current
                ? `${current.title} · ${labels[current.status]}`
                : plan.status === "completed"
                  ? "执行已结束，请检查缺口与跳过项"
                  : "等待执行"}
        </span>
        <label>
          <input
            type="checkbox"
            checked={follow}
            onChange={(e) => {
              setFollow(e.target.checked);
              setSelected(active || "");
            }}
          />
          跟随当前步骤
        </label>
        {onManage && <button onClick={onManage}>任务操作</button>}
      </div>
      <div className="progress-content">
        <div
          className="progress-step-list"
          role="tablist"
          aria-label="执行步骤"
        >
          {steps.map((s, i) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={active === s.id}
              onClick={() => {
                setFollow(false);
                setSelected(s.id);
              }}
            >
              <b>
                {String(i + 1).padStart(2, "0")} {s.title}
              </b>
              <span className={"progress-state " + s.status}>
                {labels[s.status]}
              </span>
            </button>
          ))}
        </div>
        <div className="progress-detail" role="tabpanel">
          {steps
            .filter((s) => s.id === active)
            .map((s) => (
              <article key={s.id}>
                <h3>{s.title}</h3>
                <h4>正在做什么</h4>
                <p>{s.doing}</p>
                <h4>已经得到什么 · {s.rows.length} 条</h4>
                {s.rows.length ? (
                  <ul>
                    {s.rows.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                ) : (
                  <p>尚无已返回的详细结果。</p>
                )}
                {s.issues.length > 0 && (
                  <>
                    <h4>异常与限制</h4>
                    <ul className="progress-issues">
                      {s.issues.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </>
                )}
                <h4>下一步</h4>
                <p>{s.next}</p>
                {plan.status !== "cancelled" &&
                  (onManage || onResolve) &&
                  ["failed", "waiting_manual"].includes(s.status) && (
                    <button
                      onClick={() =>
                        onResolve ? onResolve(s.id) : onManage?.()
                      }
                    >
                      {s.status === "failed"
                        ? "打开重试与处理"
                        : "补充本步骤结果"}
                    </button>
                  )}
                <h4>本步骤记录</h4>
                {s.events.length ? (
                  s.events.map((e) => (
                    <p className="progress-event" key={e.id}>
                      <time>
                        {new Date(e.at).toLocaleTimeString("zh-CN", {
                          hour12: false,
                        })}
                      </time>{" "}
                      {e.text}
                    </p>
                  ))
                ) : (
                  <p>本步骤尚无执行记录。</p>
                )}
              </article>
            ))}
        </div>
      </div>
      {batches.length > 0 && (
        <details className="progress-batches">
          <summary>
            分批分析 · {batches.length} 批记录 ·{" "}
            {batches.filter((b) => b.status === "failed").length} 批失败
          </summary>
          {batches.map((b) => (
            <article key={b.id}>
              <strong>
                {b.source} ·{" "}
                {
                  {
                    pending: "排队中",
                    running: "分析中",
                    completed: "已完成",
                    failed: "分析失败",
                  }[b.status]
                }
              </strong>
              <p>
                已保存 {b.assetCount} 条资产、{b.linkCount} 条连接证据
              </p>
              {b.summary && (
                <p>
                  <small>
                    {b.status === "completed"
                      ? "分析结果 · 需结合证据核实"
                      : "生成片段 · 尚未形成完整结论"}
                  </small>
                  <br />
                  {b.summary}
                </p>
              )}
              {b.status === "failed" && onManage && (
                <button onClick={onManage}>查看分析处理</button>
              )}
              {b.error && (
                <p className="progress-issues">
                  {b.error} · 已保存的观测仍保留
                </p>
              )}
            </article>
          ))}
        </details>
      )}
      <details className="progress-history">
        <summary>全部过程记录 · {plan.events.length} 条</summary>
        {plan.events.map((e) => (
          <p key={e.id}>
            <time>
              {new Date(e.at).toLocaleTimeString("zh-CN", { hour12: false })}
            </time>{" "}
            {e.text}
          </p>
        ))}
      </details>
    </details>
  );
}
