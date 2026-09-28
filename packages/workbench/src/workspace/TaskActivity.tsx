import type { Job } from "../task/state/taskModel";
import { jobLabels } from "../task/ui/JobPanel";
export default function TaskActivity({
  job,
  logs = [],
}: {
  job: Job;
  logs?: string[];
}) {
  return (
    <>
      <span className="eyebrow">TASK ACTIVITY</span>
      <h2>执行进展</h2>
      <div className="inspector-stats">
        <div>
          <strong>{Math.round((job.elapsed / job.duration) * 100)}%</strong>
          <small>{jobLabels[job.status]}</small>
        </div>
        <div>
          <strong>{job.updates.length}</strong>
          <small>阶段反馈</small>
        </div>
      </div>
      <p className="detail-description">
        任务开始：
        {job.startedAt
          ? new Date(job.startedAt).toLocaleString("zh-CN")
          : "尚未开始"}
        <br />
        处理方式：已有观测数据回放
      </p>
      <div className="activity-list">
        {job.updates.length ? (
          [...job.updates].reverse().map((u) => (
            <article key={u.id}>
              <time>{u.at}</time>
              <p>{u.text}</p>
            </article>
          ))
        ) : (
          <p className="detail-description">
            启动内网体检后，这里会持续记录阶段结果。
          </p>
        )}
      </div>
      {logs.length > 0 && (
        <div className="detail-section">
          <h3>部署记录</h3>
          {logs.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
    </>
  );
}
