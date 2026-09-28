import { useCallback, useEffect, useRef, useState } from "react";
import type { HoneypointCatalogItem, Snapshot } from "../../contracts/src/network";
import type { RemoteBinding } from "../../contracts/src/server-run";
import Workspace from "./App";
import TaskRail from "./task/ui/TaskRail";
import { newDeploymentTask, newTask } from "./task/state/taskModel";
import type { Task } from "./task/state/taskModel";
import { clearLegacyDeploymentStorage, deleteTaskStorage, readStored, saveTaskSnapshot, useStored } from "./task/state/storage";
import { deploymentSourceSnapshot } from "./task/state/deploymentSource.mjs";

const catalogKinds = new Set(["file", "account", "parasitic", "path", "command"]);
const recoverCatalog = (saved: HoneypointCatalogItem[]) => Array.isArray(saved)
  ? saved.filter((item) => item && catalogKinds.has(item.kind) && typeof item.id === "string" && typeof item.name === "string" && item.config && typeof item.config === "object").map((item) => ({ ...item, enabled: item.enabled !== false })) : [];
const taskKind = (task: Task) => task.kind === "deployment" ? "deployment" : "topology";

export default function Shell() {
  const [tasks, setTasks] = useStored<Task[]>("tasks", [newTask()], (saved) => Array.isArray(saved) ? saved.filter((task) => task && typeof task.id === "string") : [newTask()]);
  const [active, setActive] = useStored("active", tasks[0]?.id || "");
  const [catalog, setCatalog] = useStored<HoneypointCatalogItem[]>("deployment.catalog.v1", [], recoverCatalog);
  const [warehouseOpen, setWarehouseOpen] = useState(false);
  const [section, setSection] = useState<"topology" | "deployment">(() => taskKind(tasks.find((task) => task.id === active) ?? tasks[0]));
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [storageError, setStorageError] = useState(false);
  const [deploymentSourceId, setDeploymentSourceId] = useState("");
  const [deploymentTitle, setDeploymentTitle] = useState("");
  const [creatingDeployment, setCreatingDeployment] = useState(false);
  const [creationError, setCreationError] = useState("");
  const [requestedPage, setRequestedPage] = useState<"topology" | "analysis" | null>(null);
  const latestSnapshots = useRef(new Map<string, Snapshot>());
  const status = useCallback((id: string, value: string) => setStatuses((current) => current[id] === value ? current : { ...current, [id]: value }), []);
  useEffect(() => { const listener = () => setStorageError(true); window.addEventListener("task-storage-error", listener); return () => window.removeEventListener("task-storage-error", listener); }, []);
  useEffect(() => { tasks.filter((task) => taskKind(task) === "topology").forEach((task) => clearLegacyDeploymentStorage(task.id)); }, [tasks]);
  const sourceTasks = tasks.filter((task) => taskKind(task) === "topology");
  const sectionTasks = tasks.filter((task) => taskKind(task) === section);
  const selected = sectionTasks.some((task) => task.id === active) ? active : sectionTasks[0]?.id;
  const sourceId = sourceTasks.some((task) => task.id === deploymentSourceId) ? deploymentSourceId : sourceTasks[0]?.id ?? "";

  function chooseSection(next: "topology" | "deployment", targetPage?: "topology" | "analysis") {
    if (next === "deployment" && section === "topology" && selected) setDeploymentSourceId(selected);
    setRequestedPage(next === "topology" ? targetPage ?? null : null);
    setSection(next); setWarehouseOpen(false);
    setCreationError("");
    setCreatingDeployment(false);
    const first = tasks.find((task) => taskKind(task) === next);
    if (first) setActive(first.id);
  }
  function createTopology() { const task = newTask(); setTasks((all) => [task, ...all]); setActive(task.id); setSection("topology"); }
  function createDeployment() {
    const source = sourceTasks.find((task) => task.id === sourceId);
    if (!source) return;
    const task = newDeploymentTask(source, deploymentTitle);
    const binding = readStored<RemoteBinding | null>(source.id + ".remoteRun", null);
    const savedSnapshot = deploymentSourceSnapshot(readStored<Snapshot | null>(source.id + ".snapshot", null), binding) as Snapshot | null;
    const liveSnapshot = latestSnapshots.current.get(source.id);
    const snapshot = liveSnapshot?.demo && savedSnapshot && !savedSnapshot.demo
      ? savedSnapshot : liveSnapshot ?? savedSnapshot;
    if (!snapshot?.nodes.length) { setCreationError("所选拓扑任务尚无可用资产快照，请先完成导入或等待资产观测。"); return; }
    if (!saveTaskSnapshot(task.id, snapshot)) return;
    setTasks((all) => [task, ...all]); setActive(task.id); setSection("deployment"); setWarehouseOpen(false); setDeploymentTitle(""); setCreatingDeployment(false); setCreationError("");
  }
  function remove(id: string) {
    const remaining = tasks.filter((task) => task.id !== id);
    if (!remaining.some((task) => taskKind(task) === "topology")) remaining.push(newTask());
    setTasks(remaining);
    if (id === selected) setActive(remaining.find((task) => taskKind(task) === section)?.id ?? remaining[0].id);
    deleteTaskStorage(id);
  }
  const showCreateDeployment = section === "deployment" && (creatingDeployment || !sectionTasks.length);
  const rail = <TaskRail tasks={sectionTasks} active={showCreateDeployment ? "" : selected ?? ""} statuses={statuses} kind={section} onNew={section === "topology" ? createTopology : () => { setCreatingDeployment(true); setWarehouseOpen(false); }} onSelect={(id) => { setActive(id); setCreatingDeployment(false); setWarehouseOpen(false); }} onRename={(id, title) => setTasks((all) => all.map((task) => task.id === id ? { ...task, title } : task))} onDelete={remove} />;
  const visibleTasks = showCreateDeployment ? sourceTasks.filter((task) => task.id === sourceId).slice(0, 1) : tasks.filter((task) => task.id === selected);
  return <>{storageError && <div className="storage-error" role="alert">本机存储空间不足，最新记录未保存。请导出报告并清理不需要的任务。</div>}{visibleTasks.map((task) => <Workspace key={task.id} task={task} active onStatus={status} onSnapshot={(id, snapshot) => latestSnapshots.current.set(id, snapshot)} catalog={catalog} setCatalog={setCatalog} warehouseOpen={warehouseOpen} setWarehouseOpen={setWarehouseOpen} emptyDeployment={showCreateDeployment} onSectionChange={chooseSection} requestedPage={requestedPage} onRequestedPageApplied={() => setRequestedPage(null)} sourceTasks={sourceTasks} sourceId={sourceId} setSourceId={setDeploymentSourceId} deploymentTitle={deploymentTitle} setDeploymentTitle={setDeploymentTitle} creationError={creationError} onCreateDeployment={createDeployment} onCancelDeployment={sectionTasks.length ? () => setCreatingDeployment(false) : undefined} taskRail={rail} />)}</>;
}
