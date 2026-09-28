import { useState } from "react";
import { Check, MessageSquare, Plus, Trash2, X } from "lucide-react";
import type { Task } from "../state/taskModel";

type Props = {
  tasks: Task[];
  active: string;
  statuses: Record<string, string>;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  kind?: "topology" | "deployment";
};

export default function TaskRail({ tasks, active, statuses, onSelect, onNew, onRename, onDelete, kind = "topology" }: Props) {
  const [editing, setEditing] = useState("");
  const [name, setName] = useState("");
  const [removing, setRemoving] = useState("");
  return <section className="task-rail">
    <button className="new-task" onClick={onNew}><Plus size={16}/>{kind === "deployment" ? "新建部署任务" : "新建体检任务"}</button>
    <div className="nav-caption">{kind === "deployment" ? "蜜点部署任务" : "内网体检任务"} <span>{tasks.length}</span></div>
    <div className="task-list">{tasks.map((task) => <div className={"task-entry " + (task.id === active ? "active" : "")} key={task.id}>
      {editing === task.id ? <form onSubmit={(event) => { event.preventDefault(); onRename(task.id, name.trim() || task.title); setEditing(""); }}>
        <input autoFocus aria-label="任务名称" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setEditing(""); }}/>
        <button aria-label="保存任务名称"><Check size={13}/></button>
      </form> : <button className="task-select" onClick={() => onSelect(task.id)} onDoubleClick={() => { setEditing(task.id); setName(task.title); }} title="双击重命名">
        <MessageSquare size={14}/><span>{task.title}<small>{statuses[task.id] || "待开始"} · {new Date(task.createdAt).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })}</small></span>
      </button>}
      <button className="task-delete" aria-label={"删除任务 " + task.title} onClick={() => setRemoving(task.id)}><Trash2 size={12}/></button>
      {removing === task.id && <div className="task-delete-confirm"><span>删除本机记录？服务端任务不会取消。</span><button aria-label="确认删除任务" onClick={() => { onDelete(task.id); setRemoving(""); }}><Check size={13}/></button><button aria-label="取消删除任务" onClick={() => setRemoving("")}><X size={13}/></button></div>}
    </div>)}</div>
    <small className="task-storage-note">本机保存 · 双击任务重命名</small>
  </section>;
}
