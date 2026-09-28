export type Task = {
  id: string;
  title: string;
  createdAt: string;
  kind?: "topology" | "deployment";
  sourceTaskId?: string;
  sourceTitle?: string;
};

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

const timeLabel = () => new Date().toLocaleTimeString("zh-CN", { hour12: false });

export const newTask = (): Task => ({
  id: crypto.randomUUID(),
  title: "内网体检 · " + timeLabel(),
  createdAt: new Date().toISOString(),
  kind: "topology",
});

export const newDeploymentTask = (source: Task, title?: string): Task => ({
  id: crypto.randomUUID(),
  title: title?.trim() || "蜜点部署 · " + timeLabel(),
  createdAt: new Date().toISOString(),
  kind: "deployment",
  sourceTaskId: source.sourceTaskId ?? source.id,
  sourceTitle: source.sourceTitle ?? source.title,
});
