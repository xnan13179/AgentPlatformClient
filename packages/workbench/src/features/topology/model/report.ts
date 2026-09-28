import type { ExecutionPlan } from "../../../../../contracts/src/execution";
import type { RemoteBinding } from "../../../../../contracts/src/server-run";
import type { Job } from "../../../task/state/taskModel";
import { jobLabels } from "../../../task/ui/JobPanel";
import type { Task } from "../../../task/state/taskModel";
import type { Snapshot } from "../../../types";
export function topologyReport({
  task,
  snapshot,
  plan,
  job,
  remote,
  observed,
  extraSections = [],
}: {
  task: Task;
  snapshot: Snapshot;
  plan: ExecutionPlan;
  job: Job;
  remote: RemoteBinding | null;
  observed: boolean;
  extraSections?: string[];
}): string {
  return [
    "# " + task.title,
    "HoneyAgent 内网体检报告",
    "数据来源：" + snapshot.label,
    remote?.run.inventory
      ? "执行方式：Windows Worker 本机已有网络表项读取，不执行主动探测。"
      : remote?.run.collection
        ? "执行方式：指定目标的 TCP 连接探测，未执行漏洞检测。"
        : observed
          ? "执行方式：服务端分批导入观测，未运行真实扫描或漏洞检测。"
          : "执行方式：已有观测数据回放，未运行真实扫描或漏洞检测。",
    "开始：" + job.startedAt,
    "状态：" + jobLabels[job.status],
    "",
    "## 执行计划",
    ...plan.steps.map(
      (s) =>
        "- " +
        s.title +
        " | " +
        s.status +
        " | " +
        (s.reason || "") +
        " | " +
        (s.evidenceId || "无外部依据"),
    ),
    "",
    "## 补充结果（来源未独立验证）",
    ...plan.evidence.map(
      (e) =>
        "- " +
        e.id +
        " | " +
        e.source +
        " | " +
        e.observedAt +
        " | " +
        e.summary,
    ),
    "",
    "## 资产",
    ...snapshot.nodes.map(
      (n) =>
        "- " +
        n.name +
        " | " +
        n.ip +
        " | 端口 " +
        n.ports.join(", ") +
        " | " +
        (n.risk ? "风险标记待核实" : "无风险标记（不代表安全）"),
    ),
    "",
    "## 连接依据",
    ...snapshot.edges.map(
      (e) =>
        "- " +
        e.source +
        " → " +
        e.target +
        " | " +
        e.kind +
        " | " +
        e.evidence.map((v) => v.source + ": " + v.ref).join(", "),
    ),
    ...extraSections,
    "",
    "## 数据缺口",
    ...snapshot.warnings.map((w) => "- " + w),
    "",
    "## 逐台采集结果",
    ...(remote?.run.collection?.results || []).map(
      (r) =>
        "- " +
        r.target +
        " | " +
        r.ports.map((p) => p.port + ":" + p.status).join(", ") +
        " | " +
        r.note,
    ),
    "",
    "## Windows 本机采集",
    ...(remote?.run.inventory?.steps || []).flatMap((s) => [
      "### " + s.title + " | " + s.status + " | " + (s.observedAt || ""),
      s.error,
      ...s.notes,
      ...s.records.map((r) => JSON.stringify(r)),
    ]),
    "",
    "## 分批观测与分析",
    ...(remote?.run.topology?.batches || []).map(
      (b) =>
        "- " +
        b.id +
        " | " +
        b.source +
        " | 已保存 | " +
        b.status +
        " | " +
        (b.summary || b.error || "规则分析等待中"),
    ),
    "",
    "## 过程记录",
    ...job.updates.map((u) => u.at + " " + u.text),
  ].join("\n");
}
