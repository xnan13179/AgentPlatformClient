import type { Snapshot } from "../../../../contracts/src/network";
import TaskProgress from "../progress/TaskProgress";
import type { ExecutionPlan } from "../../../../contracts/src/execution";
export default function LocalTaskDetails({
  plan,
  sample,
  onPlan,
  onStart,
  onPause,
  onCancel,
  onDuration,
}: {
  sample?: Snapshot;
  plan: ExecutionPlan;
  onPlan: () => void;
  onStart: () => void;
  onPause: () => void;
  onCancel: () => void;
  onDuration: (seconds: number) => void;
}) {
  const active = ["running", "paused", "waiting_manual"].includes(plan.status);
  const labels: Record<string, string> = {
    draft: "尚未开始",
    running: "演示运行中",
    paused: "已暂停",
    waiting_manual: "等待人工结果",
    completed: "演示已完成",
    cancelled: "已取消",
    pending: "待执行",
    reported: "人工提交",
    reused: "复用结果",
    skipped: "已跳过",
    failed: "失败",
  };
  return (
    <section className="local-task-details">
      <h3>本地流程演示</h3>
      <p>
        用于演示自动执行、人工补充和步骤跳过。真实检查请回到拓扑页新建任务。
      </p>
      {plan.status !== "draft" && (
        <TaskProgress sample={sample} plan={plan} onManage={onPlan} />
      )}
      <details className="local-plan-options" open>
        <summary>演示计划与控制</summary>
        <p>
          演示已有数据的流程，可配置人工补充、复用和跳过；不会扫描网络，也不会向
          Windows Agent 下发操作。
        </p>
        <p role="status">
          {labels[plan.status]} · {plan.scope.length} 个目标
        </p>
        <label>
          演示时长
          <select
            aria-label="体检回放时长"
            disabled={active}
            value={plan.duration}
            onChange={(e) => onDuration(Number(e.target.value))}
          >
            <option value={90}>快速演示 · 90 秒</option>
            <option value={1800}>持续演示 · 30 分钟</option>
          </select>
        </label>
        <div className="server-actions">
          <button onClick={onPlan}>配置本地演示计划</button>
          {plan.status === "running" ? (
            <button onClick={onPause}>暂停演示</button>
          ) : (
            <button onClick={onStart}>
              {plan.status === "paused"
                ? "继续演示"
                : plan.status === "waiting_manual"
                  ? "补充演示结果"
                  : "开始演示"}
            </button>
          )}
          {active && <button onClick={onCancel}>取消演示</button>}
        </div>
        <ol>
          {plan.steps.map((step) => (
            <li key={step.id}>
              {step.title} · {labels[step.status] || step.status}
              {step.reason ? " · " + step.reason : ""}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
