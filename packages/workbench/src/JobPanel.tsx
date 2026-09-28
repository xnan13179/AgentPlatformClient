import { Download, Sparkles, ListChecks } from "lucide-react";
import { stages, jobStage } from "./lib/job.mjs";
export type Job = {
  status: string;
  elapsed: number;
  duration: number;
  startedAt: string;
  updates: { id: string; text: string; at: string }[];
  stage?: number;
  progress?: number;
  discoveryProgress?: number;
};
export const jobLabels: Record<string, string> = {
  idle: "待开始",
  running: "体检中",
  paused: "已暂停",
  waiting_manual: "等待人工结果",
  cancelled: "已取消",
  completed: "已完成",
};
export function JobPanel({
  job,
  onReport,
  onView,
  managed = false,
  mode,
  label = "拓扑任务",
  steps,
  statusText,
}: {
  label?: string;
  statusText?: string;
  steps?: { title: string; status: string; reason: string }[];
  job: Job;
  onReport: () => void;
  onView: () => void;
  managed?: boolean;
  mode: string;
}) {
  if (!managed && job.status === "idle")
    return (
      <section className="job-panel idle">
        <div className="job-heading">
          <div>
            <Sparkles size={17} />
            <strong>拓扑工作区</strong>
            <span>查看已有数据</span>
          </div>
          <button onClick={onView}>
            <ListChecks size={13} />
            查看任务
          </button>
        </div>
        <p className="job-bottom">
          开始检查请点击右上角“新建拓扑任务”。选中图中的设备，可查看详情或向 AI
          提问。
        </p>
      </section>
    );
  const progress =
      job.progress ?? Math.round((job.elapsed / job.duration) * 100),
    stage = jobStage(job);
  return (
    <section className={"job-panel " + job.status}>
      <div className="job-heading">
        <div>
          <Sparkles size={17} />
          <strong>{label}</strong>
          <span>{statusText || jobLabels[job.status]}</span>
          <small>
            {mode === "automatic" ? "全自动" : "协作模式"} ·{" "}
            {managed ? "服务端快照" : "本地演示"}
          </small>
        </div>
        <div>
          <button onClick={onView}>
            <ListChecks size={13} />
            查看任务
          </button>
          {(job.status === "completed" ||
            (managed && job.status !== "idle")) && (
            <button onClick={onReport}>
              <Download size={13} />
              报告
            </button>
          )}
        </div>
      </div>
      <div
        className="job-track"
        role="progressbar"
        aria-label="体检进度"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ width: progress + "%" }} />
      </div>
      <div className="job-stages">
        {steps
          ? steps.map((s, i) => (
              <span
                key={s.title}
                title={s.reason}
                className={s.status === "running" ? "current" : ""}
              >
                {String(i + 1).padStart(2, "0")} {s.title}
                {s.status === "skipped"
                  ? " · 未执行"
                  : s.status === "completed"
                    ? " · 结束"
                    : ""}
              </span>
            ))
          : stages.map((s, i) => (
              <span
                key={s}
                className={
                  i === stage && job.status !== "idle" ? "current" : ""
                }
              >
                {String(i + 1).padStart(2, "0")} {s}
              </span>
            ))}
      </div>
      <div className="job-bottom">
        <span>
          {job.updates.at(-1)?.text ||
            "按任务目标制定执行计划，可复用结果、人工接管或说明跳过原因。"}
        </span>
        <time>
          {Math.floor(job.elapsed / 60)
            .toString()
            .padStart(2, "0")}
          :
          {Math.floor(job.elapsed % 60)
            .toString()
            .padStart(2, "0")}{" "}
          · {progress}%
        </time>
      </div>
    </section>
  );
}
