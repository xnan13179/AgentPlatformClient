import TaskProgress from "./task/progress/TaskProgress";
import PlatformSettings from "./settings/PlatformSettings";
import LocalTaskDetails from "./task/ui/LocalTaskDetails";
import { extensionIds, useExtensions } from "@honeyagent/extensions";
import {
  GitBranch,
  Hexagon,
  Info,
  Network,
  PanelRightClose,
  PanelRightOpen,
  Settings2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import type { ExecutionPlan } from "../../contracts/src/execution";
import type { HoneypointCatalogItem } from "../../contracts/src/network";
import type { Dispatch, SetStateAction } from "react";
import type { RemoteBinding } from "../../contracts/src/server-run";
import AISettings from "./settings/AISettings";
import BrowserSettings from "./settings/BrowserSettings";
import { JobPanel, jobLabels } from "./task/ui/JobPanel";
import PlanEditor from "./task/ui/PlanEditor";
import ServerRunPanel from "./platform/server/ServerRunPanel";
import { infer } from "./features/topology/model/data";
import { topologyReport } from "./features/topology/model/report";
import { useTopologyModule } from "./features/topology/useModule";
import { useTopology } from "./features/topology/state/useTopology";
import { discoveredCount, jobStage } from "./lib/job.mjs";
import {
  advancePlan,
  controlPlan,
  createPlan,
  planToJob,
  recoverPlan,
  startPlan,
} from "./task/state/plan";
import { browserOnly } from "./runtime";
import type { Task } from "./task/state/taskModel";
import { useStored } from "./task/state/storage";
import type { AIConfig, Message, Page } from "./types";
import ChatPanel from "./workspace/ChatPanel";
import type { WorkspaceContext } from "./workspace/contracts";
const names: Record<Page, string> = {
  topology: "网络拓扑",
  deployment: "蜜点部署",
  analysis: "归因分析",
};
const uid = () => crypto.randomUUID();
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function App({
  task,
  taskRail,
  active,
  onStatus,
  onSnapshot,
  catalog,
  setCatalog,
  warehouseOpen,
  setWarehouseOpen,
  emptyDeployment = false,
  onSectionChange,
  requestedPage,
  onRequestedPageApplied,
  sourceTasks,
  sourceId,
  setSourceId,
  deploymentTitle,
  setDeploymentTitle,
  creationError,
  onCreateDeployment,
  onCancelDeployment,
}: {
  task: Task;
  taskRail: ReactNode;
  active: boolean;
  onStatus: (id: string, status: string) => void;
  onSnapshot: (id: string, snapshot: import("../../contracts/src/network").Snapshot) => void;
  catalog: HoneypointCatalogItem[];
  setCatalog: Dispatch<SetStateAction<HoneypointCatalogItem[]>>;
  warehouseOpen: boolean;
  setWarehouseOpen: Dispatch<SetStateAction<boolean>>;
  emptyDeployment?: boolean;
  onSectionChange: (section: "topology" | "deployment", targetPage?: "topology" | "analysis") => void;
  requestedPage: "topology" | "analysis" | null;
  onRequestedPageApplied: () => void;
  sourceTasks: Task[];
  sourceId: string;
  setSourceId: (id: string) => void;
  deploymentTitle: string;
  setDeploymentTitle: (title: string) => void;
  creationError: string;
  onCreateDeployment: () => void;
  onCancelDeployment?: () => void;
}) {
  const [page, setPage] = useStored<Page>(
    task.id + ".page",
    task.kind === "deployment" ? "deployment" : "topology",
    (saved) =>
      task.kind === "deployment" ? "deployment" : saved === "topology" || extensionIds.includes(saved) ? saved : "topology",
  );
  useEffect(() => { if (task.kind !== "deployment" && requestedPage) { setPage(requestedPage); onRequestedPageApplied(); } }, [task.kind, requestedPage, setPage, onRequestedPageApplied]);
  const [remote, setRemote] = useStored<RemoteBinding | null>(
      task.id + ".remoteRun",
      null,
      (saved) => (browserOnly ? null : saved),
    ),
    [serverOpen, setServerOpen] = useState(false);
  const [taskCreation, setTaskCreation] = useState(false);
  const topology = useTopology(
    task.id,
    remote?.run.topology,
    !!remote && remote.run.plan.executor !== "demo",
  );
  const {
    snapshot,
    setSnapshot,
    selected,
    setSelected,
    setEdge,
    setCount,
    setScanning,
  } = topology;
  useEffect(() => { if (task.kind !== "deployment") onSnapshot(task.id, snapshot); }, [task.id, task.kind, snapshot, onSnapshot]);
  const [rightOpen, setRightOpen] = useState(true),
    [chatOpen, setChatOpen] = useStored(task.id + ".chatOpen", false),
    [settings, setSettings] = useState(false),
    [aiSettings, setAISettings] = useState(false),
    [taskView, setTaskView] = useState<
      "task" | "connection" | "nodes" | "demo"
    >("task"),
    [toast, setToast] = useState("");
  const [messages, setMessages] = useStored<Message[]>(
      task.id + ".messages",
      [
        {
          id: "welcome",
          role: "assistant",
          text:
            task.kind === "deployment"
              ? "蜜点部署任务已就绪。本任务的概览、布点记录和聊天独立保存；当前部署为本地模拟。"
              : extensionIds.length === 0
              ? "网络工作区已就绪。可以导入观测、查看连接证据或询问当前节点。"
              : browserOnly
                ? "工作区已就绪。可以探索示例网络、预览蜜点布置和回放攻击事件，聊天当前使用本地规则回复。"
                : "工作区已就绪。你可以让我解读网络、推荐布点，或按证据复盘事件。当前使用本地演示模式，点击设置可接入硅基流动。",
          mode: "demo",
        },
      ],
      (saved) =>
        saved.map((m) =>
          m.pending
            ? {
                ...m,
                pending: false,
                text: m.text + "\n回答因客户端关闭而中断。",
              }
            : m,
        ),
    ),
    [input, setInput] = useStored(task.id + ".input", ""),
    [ai, setAI] = useState<AIConfig>({
      configured: false,
      model: "",
      available: !!window.honeyagent,
    }),
    [live, setLive] = useState(false),
    [includeContext, setIncludeContext] = useState(false),
    [pending, setPending] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null),
    threadRef = useRef<HTMLDivElement>(null),
    chatRef = useRef<HTMLTextAreaElement>(null),
    pendingRef = useRef<string | null>(null),
    mainRef = useRef<HTMLElement>(null);
  const [localPlan, setLocalPlan] = useStored<ExecutionPlan>(
    task.id + ".executionPlan",
    createPlan(remote?.run.plan.scope ?? snapshot.nodes.map((n) => n.ip)),
    recoverPlan,
  );
  const plan = remote?.run.plan ?? localPlan,
    setPlan = setLocalPlan;
  const [planOpen, setPlanOpen] = useState(false),
    [graphView, setGraphView] = useStored(task.id + ".graphView", "3d");
  const job = {
      ...planToJob(plan),
      ...(remote?.run.inventory
        ? {
            progress: Math.round(
              (remote.run.inventory.processed / remote.run.inventory.total) *
                100,
            ),
          }
        : {}),
      ...(remote?.run.collection
        ? {
            progress: Math.round(
              (remote.run.collection.processed /
                remote.run.collection.targets.length) *
                100,
            ),
          }
        : {}),
    },
    graphRunning = plan.status !== "draft",
    seenEvents = useRef(plan.events.length);
  useEffect(() => {
    if (remote) setScanning(false);
  }, [!!remote]);
  const current = snapshot.nodes.find((n) => n.id === selected) ||
    snapshot.nodes[0] || {
      id: "",
      name: "等待资产观测",
      ip: "",
      subnet: "未知",
      type: "未知",
      managed: false,
      risk: false,
      ports: [],
      os: "未知",
      index: 0,
    };
  useEffect(() => {
    window.honeyagent
      ?.getConfig()
      .then(setAI)
      .catch(() => {});
    return () => {
      if (pendingRef.current)
        void window.honeyagent?.cancel(pendingRef.current);
    };
  }, []);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(
    () =>
      window.honeyagent?.onAI((e) => {
        setMessages((all) =>
          all.map((m) =>
            m.id === e.id
              ? {
                  ...m,
                  text:
                    m.text +
                    (e.delta || "") +
                    (e.error ? "\n\n" + e.error : ""),
                  pending: !e.done,
                }
              : m,
          ),
        );
        if (e.done) setPending((p) => (p === e.id ? null : p));
      }),
    [],
  );
  useEffect(() => {
    if (chatOpen && active) chatRef.current?.focus();
  }, [chatOpen, active]);
  useEffect(() => {
    threadRef.current?.scrollTo({
      top: threadRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, chatOpen]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (active)
      window.honeyagent
        ?.getConfig()
        .then(setAI)
        .catch(() => {});
  }, [active]);
  useEffect(() => {
    if (task.kind !== "deployment") onStatus(task.id, jobLabels[job.status] || "待开始");
  }, [job.status, task.id, onStatus]);
  useEffect(() => {
    if (remote || plan.status !== "running") return;
    let previous = Date.now();
    const timer = setInterval(() => {
      const time = Date.now(),
        seconds = (time - previous) / 1000;
      previous = time;
      setPlan((p) => advancePlan(p, seconds));
    }, 1000);
    return () => clearInterval(timer);
  }, [plan.status, !!remote]);
  useEffect(() => {
    if (plan.events.length < seenEvents.current) seenEvents.current = 0;
    const updates = plan.events.slice(seenEvents.current);
    seenEvents.current = plan.events.length;
    if (updates.length)
      setMessages((m) => [
        ...m,
        ...updates.map((e) => ({
          id: e.id,
          role: "assistant" as const,
          text: e.text,
          mode: (e.type.startsWith("observation.") ||
          e.type.startsWith("analysis.") ||
          e.type.startsWith("collection.") ||
          e.type.startsWith("inventory.")
            ? "system"
            : "demo") as Message["mode"],
          context: "执行计划",
        })),
      ]);
    if (plan.status !== "draft" && !topology.observed)
      setCount(discoveredCount(job, snapshot.nodes.length));
  }, [plan.id, plan.version]);
  function confirmPlan() {
    try {
      setScanning(false);
      if (plan.status === "draft") setCount(0);
      setPlan(startPlan(plan));
      setPlanOpen(false);
    } catch (e) {
      notify(errorText(e));
    }
  }
  function startHealth() {
    if (remote) {
      setServerOpen(true);
      return;
    }
    setScanning(false);
    setPage("topology");
    if (["completed", "cancelled"].includes(plan.status)) {
      setPlan(
        createPlan(
          snapshot.nodes.map((n) => n.ip),
          plan.mode,
          plan.duration,
        ),
      );
      seenEvents.current = 0;
      setPlanOpen(true);
      return;
    }
    if (
      (plan.mode === "collaborative" && plan.status === "draft") ||
      plan.status === "waiting_manual"
    ) {
      setPlanOpen(true);
      return;
    }
    confirmPlan();
  }
  function stopHealth(cancel = false) {
    if (remote) {
      setServerOpen(true);
      return;
    }
    try {
      setPlan(controlPlan(plan, cancel ? "cancel" : "pause"));
    } catch (e) {
      notify(errorText(e));
    }
  }
  function report() {
    const content = topologyReport({
      task,
      snapshot,
      plan,
      job,
      remote,
      observed: topology.observed,
      extraSections: extensions.flatMap(
        (module) => module.reportSections || [],
      ),
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([content], { type: "text/markdown;charset=utf-8" }),
    );
    a.download = "HoneyAgent-" + task.id.slice(0, 8) + "-体检报告.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function changePage(p: Page) {
    if (p === "deployment" && task.kind !== "deployment") { onSectionChange("deployment"); return; }
    if (p !== "deployment" && (task.kind === "deployment" || emptyDeployment)) { onSectionChange("topology", p); return; }
    setWarehouseOpen(false);
    modules.find((m) => m.id === page)?.onDeactivate?.();
    modules.find((m) => m.id === p)?.onActivate?.();
    setPage(p);
    setChatOpen(false);
    setEdge(null);
  }
  function notify(text: string) {
    setToast(text);
  }
  function append(text: string) {
    setMessages((m) => [
      ...m,
      {
        id: uid(),
        role: "assistant",
        text,
        mode: "demo",
        context: names[page],
      },
    ]);
  }
  function resetData(raw: unknown) {
    if (remote) {
      notify("请先在查看任务面板解除本机关联，再更换资产数据。");
      return;
    }
    try {
      const s = infer(raw);
      if (!s.nodes.length)
        throw Error(
          "本地拓扑文件至少需要一台资产；仅含证据的批次请在查看任务中导入。",
        );
      setPlan(
        createPlan(
          s.nodes.map((n) => n.ip),
          plan.mode,
          plan.duration,
        ),
      );
      seenEvents.current = 0;
      extensions.forEach((module) => module.onDatasetReplaced?.(s));
      setSnapshot(s);
      setSelected(s.nodes[0].id);
      setCount(s.nodes.length);
      setScanning(false);
      setEdge(null);
      notify(
        `已解析 ${s.nodes.length} 台资产、${s.edges.length} 条关系。已通知关联模块更新资产引用。`,
      );
    } catch (e) {
      notify(errorText(e));
    }
  }
  async function importData(file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("请选择 2 MB 以内的 JSON 文件。");
      return;
    }
    try {
      resetData(JSON.parse(await file.text()));
    } catch (e) {
      notify("导入失败：" + errorText(e));
    }
  }
  function demoReply(text: string) {
    if (/体检/.test(text)) {
      setTaskView("task");
      setTaskCreation(!remote);
      setServerOpen(true);
      return;
    }
    if (/暂停|停止/.test(text)) {
      modules.forEach((module) => module.onDeactivate?.());
      setScanning(false);
      if (job.status === "running") stopHealth();
      else append("已暂停当前回放与动态发现。");
      return;
    }
    const action = modules
      .flatMap((module) => module.assistant.actions)
      .find((action) => action.matches(text));
    append(action ? action.run(text) : currentModule.assistant.reply());
  }

  async function send(text = input) {
    text = text.trim();
    if (!text || pending) return;
    setInput("");
    setChatOpen(true);
    const user: Message = {
      id: uid(),
      role: "user",
      text,
      mode: live ? "live" : "demo",
      context: names[page] + " · " + currentModule.assistant.label,
    };
    setMessages((m) => [...m, user]);
    if (/^(开始|启动).*(体检)$/.test(text) || text === "内网体检") {
      setTaskView("task");
      setTaskCreation(!remote);
      setServerOpen(true);
      return;
    }
    if (!live) {
      demoReply(text);
      return;
    }
    if (!includeContext && /节点|资产|这台|这台主机/.test(text)) {
      append(
        "已关联当前节点。请勾选发送当前资产 / 事件摘要后重发，让模型依据节点数据分析。",
      );
      return;
    }
    if (!window.honeyagent || !ai.configured || !ai.model) {
      append("请先在桌面客户端配置硅基流动密钥与模型。");
      setSettings(true);
      return;
    }
    const id = uid();
    setPending(id);
    setMessages((m) => [
      ...m,
      {
        id,
        role: "assistant",
        text: "",
        mode: "live",
        pending: true,
        context: names[page],
      },
    ]);
    const context = includeContext
      ? JSON.stringify(currentModule.assistant.context)
      : "";
    try {
      await window.honeyagent.chat({
        id,
        messages: [
          ...messages.filter((m) => m.mode === "live" && !m.pending),
          user,
        ]
          .slice(-16)
          .map((m) => ({ role: m.role, content: m.text })),
        context,
      });
    } catch (e) {
      setMessages((m) =>
        m.map((x) =>
          x.id === id
            ? { ...x, text: "连接失败：" + errorText(e), pending: false }
            : x,
        ),
      );
      setPending(null);
    }
  }
  const displayedSnapshot =
    !topology.observed && graphRunning && jobStage(job) < 2
      ? { ...snapshot, edges: [] }
      : snapshot;
  const workspaceContext: WorkspaceContext = {
    taskId: task.id,
    isDeploymentTask: task.kind === "deployment",
    sourceTitle: task.sourceTitle,
    page,
    topology,
    current,
    graphView,
    setGraphView,
    displayedSnapshot,
    job,
    plan,
    sourceLabel:
      remote?.run.collection || remote?.run.inventory
        ? "服务端采集与补充观测"
        : snapshot.demo
          ? "演示样例"
          : "用户导入",
    graphFooter: remote?.run.inventory
      ? "Windows 网络表项；路由 / ARP 不代表物理直连"
      : remote?.run.collection
        ? "TCP 发现资产；连线需补充连接证据"
        : "连接来自 LLDP / FDB / 流量证据",
    notify,
    navigate: changePage,
    openDetails: () => setRightOpen(true),
    ask: (text) => {
      setChatOpen(true);
      setInput(text);
      chatRef.current?.focus();
    },
    catalog,
    setCatalog,
    openWarehouse: () => { if (task.kind === "deployment") setPage("deployment"); setChatOpen(false); setWarehouseOpen(true); },
  };
  const extensions = useExtensions(workspaceContext);
  const prepareDeployment = extensions.find(
    (module) => module.commands?.["deployment.prepare"],
  )?.commands?.["deployment.prepare"];
  const topologyModule = useTopologyModule(workspaceContext, {
    onCreate: () => {
      setTaskView("task");
      if (remote)
        notify(
          "当前任务已关联服务端运行。新采集请从左侧新建独立任务，现有结果会保留。",
        );
      setTaskCreation(!remote);
      setServerOpen(true);
    },
    resetData,
    onDeploy: task.kind === "deployment" ? prepareDeployment : extensionIds.includes("deployment") ? () => changePage("deployment") : undefined,
    decorations: extensions.find((module) => module.decorations)?.decorations,
  });
  const modules = [topologyModule, ...extensions];
  const currentModule =
    modules.find((module) => module.id === page) || topologyModule;
  useEffect(() => { if (task.kind === "deployment") onStatus(task.id, currentModule.taskStatus ?? "待部署"); }, [task.id, task.kind, currentModule.taskStatus, onStatus]);
  const showingWarehouse = warehouseOpen && !!modules.find((module) => module.id === "deployment")?.warehouse;
  const sidebarModule = showingWarehouse || emptyDeployment ? "deployment" : page;
  return (
    <div
      data-feature={showingWarehouse || emptyDeployment ? "deployment" : page}
      className={`app-shell ${!showingWarehouse && !emptyDeployment && rightOpen && currentModule.showInspector !== false ? "" : "details-closed"}`}
    >
      <header className="module-header">
        <div className="brand">
          <div className="brand-symbol">
            <Network size={23} />
          </div>
          <div>
            <strong>HoneyAgent</strong>
            <small>内网欺骗防御平台</small>
          </div>
        </div>
        <nav className="module-switcher" aria-label="模块切换">
          {modules.map((module, i) => {
            const p = module.id,
              I =
                p === "topology"
                  ? Network
                  : p === "analysis"
                    ? GitBranch
                    : Hexagon;
            return (
              <button
                key={p}
                onClick={() => changePage(p)}
                className={"module-tab " + (sidebarModule === p ? "active" : "")}
                aria-current={sidebarModule === p ? "page" : undefined}
              >
                <I size={19} />
                <span>{names[p]}</span>
                <small>0{i + 1}</small>
              </button>
            );
          })}
        </nav>
      </header>
      <aside className="sidebar" aria-label="当前模块侧栏">
        <div className="module-sidebar-heading">
          <span>当前模块</span>
          <strong>{names[sidebarModule]}</strong>
          <small>{sidebarModule === "deployment" ? "部署任务与蜜点配置" : sidebarModule === "analysis" ? "任务研判与证据分析" : "内网体检与拓扑资产"}</small>
        </div>
        {(page === "deployment" || showingWarehouse || emptyDeployment) && modules.some((module) => module.id === "deployment") && <button className={"nav-item warehouse-nav " + (showingWarehouse ? "active" : "")} onClick={workspaceContext.openWarehouse}><Hexagon size={19} /><span>蜜点仓库</span></button>}
        {!showingWarehouse && currentModule.sidebar}
        {taskRail}
        <div className="sidebar-bottom">
          <button
            className="settings-button"
            aria-label="打开设置"
            onClick={() => setSettings(true)}
          >
            <Settings2 size={16} />
            <span>
              设置
              <small>{ai.configured ? "硅基流动已配置" : "本地演示模式"}</small>
            </span>
            <span className={"dot " + (ai.configured ? "green" : "gray")} />
          </button>
          <div className="build-label">
            <ShieldCheck size={13} />{" "}
            {browserOnly ? "WEB WORKSPACE" : "DESKTOP LAB"} <span>v0.7.0</span>
          </div>
        </div>
      </aside>
      <main className="main-panel" ref={mainRef}>
        <header className="topbar">
          <div>
            {showingWarehouse ? "全局配置" : emptyDeployment ? "蜜点部署" : task.title} <span>/</span> <b>{showingWarehouse ? "蜜点仓库" : emptyDeployment ? "新建任务" : names[page]}</b>
          </div>
          <div className="topbar-right">
            <span className="environment-tag">
              {browserOnly
                ? "WEB"
                : window.honeyagent
                  ? "DESKTOP"
                  : "WEB PREVIEW"}
            </span>
            <span className="demo-tag">
              {page === "analysis"
                ? "演示事件"
                : remote?.run.collection
                  ? "TCP 采集"
                  : snapshot.demo
                    ? "示例观测"
                    : "导入观测"}
            </span>
            {!showingWarehouse && !emptyDeployment && currentModule.showInspector !== false && <button
              className="icon-button"
              aria-label="切换详情面板"
              onClick={() => setRightOpen(!rightOpen)}
            >
              {rightOpen ? (
                <PanelRightClose size={18} />
              ) : (
                <PanelRightOpen size={18} />
              )}
            </button>}
          </div>
        </header>
        <div
          className={
            "visual-workspace " + (page === "topology" ? "topology-page" : "")
          }
          hidden={chatOpen && !showingWarehouse && !emptyDeployment}
        >
          {showingWarehouse ? modules.find((module) => module.id === "deployment")?.warehouse : emptyDeployment ? <div className="deployment-create">
            <span className="eyebrow">DEPLOYMENT TASK</span>
            <h1>{onCancelDeployment ? "新建蜜点部署任务" : "还没有蜜点部署任务"}</h1>
            <p>选择一项拓扑任务的当前资产快照作为输入。创建时复制快照；之后拓扑任务的新观测不会自动覆盖本任务的概览、布点记录和 AI 聊天。</p>
            <label>任务名称<input value={deploymentTitle} onChange={(event) => setDeploymentTitle(event.target.value)} placeholder="例如：办公区蜜点部署" maxLength={40} /></label>
            <label>选择资产输入<select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>{sourceTasks.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}</select></label>
            <div className="deployment-source-preview" aria-label="资产输入预览">
              <strong>{snapshot.label}</strong>
              <span>{snapshot.nodes.length} 台资产 · {snapshot.edges.length} 条连接证据</span>
              <small>{snapshot.demo ? "演示快照：仅用于本地试用" : "当前拓扑快照：请核对资产和证据缺口后再创建"}</small>
              {!!snapshot.warnings.length && <small>{snapshot.warnings.length} 项证据缺口；可先在拓扑任务中查看明细。</small>}
            </div>
            {creationError && <p role="alert" className="validation bad">{creationError}</p>}
            <div className="warehouse-actions"><button className="primary" onClick={onCreateDeployment}>创建蜜点部署任务</button>{onCancelDeployment && <button onClick={onCancelDeployment}>取消</button>}</div>
            <p className="warehouse-hint">蜜点类型与参数在全局蜜点仓库配置。当前部署为本地模拟，不会对目标主机执行操作。</p>
          </div> : <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">{currentModule.eyebrow}</span>
              <h1>
                {currentModule.title}
                {currentModule.modeLabel && (
                  <span className="mode-tag">{currentModule.modeLabel}</span>
                )}
              </h1>
              <p>{currentModule.summary}</p>
            </div>
            <div className="heading-actions">{currentModule.heading}</div>
          </div>
          {currentModule.showJobPanel !== false && <JobPanel
            label={
              remote?.run.inventory
                ? "Windows 网络采集"
                : remote?.run.collection
                  ? "TCP 资产采集"
                  : undefined
            }
            steps={
              remote?.run.collection || remote?.run.inventory
                ? plan.steps
                : undefined
            }
            statusText={
              remote?.run.collection?.status === "partial" ||
              remote?.run.inventory?.status === "partial"
                ? "已结束 · 存在缺口"
                : undefined
            }
            job={job}
            onView={() => {
              setTaskView("task");
              setTaskCreation(false);
              setServerOpen(true);
            }}
            managed={!!remote}
            mode={plan.mode}
            onReport={report}
          />}
          {currentModule.showTaskProgress !== false && page === "topology" && (remote || plan.status !== "draft") && (
            <TaskProgress
              initiallyOpen={false}
              sample={snapshot}
              plan={plan}
              run={remote?.run}
              onResolve={() => {
                if (!remote) {
                  setServerOpen(false);
                  setPlanOpen(true);
                } else {
                  setTaskView("task");
                  setTaskCreation(false);
                  setServerOpen(true);
                }
              }}
              onManage={() => {
                setTaskView(remote ? "task" : "demo");
                setTaskCreation(false);
                setServerOpen(true);
              }}
            />
          )}
          <div
            className={
              "work-area " + (page === "topology" ? "topology-workspace" : "")
            }
          >
            {currentModule.workspace}
          </div>
          </>}
        </div>
        <ChatPanel
          task={task}
          title={currentModule.title}
          assistant={currentModule.assistant}
          chatOpen={chatOpen && !showingWarehouse && !emptyDeployment}
          pending={pending}
          job={job}
          statusLabel={task.kind === "deployment" ? currentModule.taskStatus : undefined}
          messages={messages}
          threadRef={threadRef}
          chatRef={chatRef}
          send={send}
          live={live}
          input={input}
          setInput={setInput}
          setLive={setLive}
          ai={ai}
          setSettings={setSettings}
          includeContext={includeContext}
          setIncludeContext={setIncludeContext}
        />
        {!showingWarehouse && !emptyDeployment && <nav className="workspace-switcher" aria-label="中央界面切换">
          <div role="tablist" aria-label="工作区视图">
            {page === "deployment" && currentModule.workspaceTabs ? <>
              {currentModule.workspaceTabs.map((tab) => <button key={tab.id} role="tab" aria-selected={!chatOpen && tab.selected} className={!chatOpen && tab.selected ? "active" : ""} onClick={() => {setChatOpen(false); tab.onSelect();}}><Network size={17} />{tab.label}</button>)}
            </> : <>
            <button
              role="tab"
              aria-selected={!chatOpen}
              className={!chatOpen ? "active" : ""}
              onClick={() => setChatOpen(false)}
            >
              <Network size={17} />
              {names[page]}
            </button>
            </>}
            <button
              role="tab"
              aria-selected={chatOpen}
              className={chatOpen ? "active" : ""}
              onClick={() => setChatOpen(true)}
            >
              <Sparkles size={17} />
              AI 聊天{pending && <span className="dot blue" />}
            </button>
          </div>
          <span className="switcher-status">
            <i
              className={"dot " + (job.status === "running" ? "blue" : "gray")}
            />
            {task.kind === "deployment" ? currentModule.taskStatus : jobLabels[job.status]}
            {task.kind !== "deployment" && job.status === "running"
              ? " · " +
                Math.floor(job.elapsed / 60) +
                " 分 " +
                Math.floor(job.elapsed % 60) +
                " 秒"
              : ""}
          </span>
        </nav>}
      </main>
      {!showingWarehouse && !emptyDeployment && rightOpen && currentModule.showInspector !== false && (
        <aside className="details">
          <div className="details-heading">
            <span>{currentModule.inspectorTitle}</span>
            <button
              className="icon-button"
              aria-label="关闭详情"
              onClick={() => setRightOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="inspector-tabs" role="tablist" aria-label="详情视图" style={{gridTemplateColumns: `repeat(${currentModule.inspectorTabs?.length ?? 4}, minmax(0, 1fr))`}}>
            {(currentModule.inspectorTabs ?? [
              {id: "details", label: currentModule.detailLabel},
              {id: "connections", label: "关联"},
              {id: "risk", label: "风险"},
              {id: "activity", label: "进展"},
            ]).map(({id: key, label}) => (
              <button
                key={key}
                role="tab"
                aria-selected={currentModule.rightView === key}
                className={currentModule.rightView === key ? "active" : ""}
                onClick={() => currentModule.setRightView(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="details-body">{currentModule.inspector}</div>
          <div className="details-footer">
            <ShieldCheck size={15} />
            <span>
              {currentModule.footer}
              <small>{currentModule.footerHint}</small>
            </span>
          </div>
        </aside>
      )}
      <ServerRunPanel
        open={serverOpen}
        dataSummary={`${snapshot.demo ? "演示样例" : "已导入数据"} · ${snapshot.nodes.length} 台资产 · ${snapshot.edges.length} 条关系`}
        view={taskCreation ? "task" : taskView}
        onView={setTaskView}
        onCreate={() => {
          setTaskView("task");
          setTaskCreation(true);
        }}
        localControls={
          <LocalTaskDetails
            sample={snapshot}
            plan={localPlan}
            onPlan={() => {
              setServerOpen(false);
              setTaskCreation(false);
              setPlanOpen(true);
            }}
            onStart={() => {
              setServerOpen(false);
              setTaskCreation(false);
              startHealth();
            }}
            onPause={() => stopHealth()}
            onCancel={() => stopHealth(true)}
            onDuration={(n) =>
              setPlan(
                createPlan(
                  snapshot.nodes.map((a) => a.ip),
                  plan.mode,
                  n,
                ),
              )
            }
          />
        }
        creation={taskCreation}
        onPreviewImport={async (file) => {
          if (remote) throw Error("当前任务已关联服务端运行，请新建独立任务。");
          if (file.size > 2 * 1024 * 1024)
            throw Error("请选择 2 MB 以内的 JSON 文件。");
          const raw = JSON.parse(await file.text());
          const preview = infer(raw);
          if (!preview.nodes.length) throw Error("文件至少需要一台资产。");
          return {
            assets: preview.nodes.length,
            relations: preview.edges.length,
            warnings: preview.warnings,
            apply: () => {
              resetData(raw);
              setServerOpen(false);
              setTaskCreation(false);
            },
          };
        }}
        onClose={() => {
          setServerOpen(false);
          setTaskCreation(false);
        }}
        task={task}
        plan={plan}
        binding={remote}
        onBinding={(value) => {
          setRemote(value);
          if (!value) {
            setPlan(createPlan(localPlan.scope, plan.mode, plan.duration));
            seenEvents.current = 0;
          }
        }}
      />
      {planOpen && !remote && (
        <PlanEditor
          conversationId={task.id}
          title={task.title}
          plan={plan}
          onChange={setPlan}
          onClose={() => {
            setPlanOpen(false);
            setTaskCreation(false);
            setTaskView("demo");
            setServerOpen(true);
          }}
          onStart={confirmPlan}
        />
      )}
      <input
        ref={fileRef}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          void importData(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {settings && browserOnly && (
        <BrowserSettings
          onClose={() => setSettings(false)}
          view={graphView}
          onView={setGraphView}
          rightOpen={rightOpen}
          onDemo={() => {
            setSettings(false);
            setTaskCreation(false);
            setTaskView("demo");
            setServerOpen(true);
          }}
          onRight={() => setRightOpen((v) => !v)}
        />
      )}{" "}
      {settings && !browserOnly && (
        <PlatformSettings
          onClose={() => setSettings(false)}
          onSelect={(view) => {
            setSettings(false);
            if (view === "ai") setAISettings(true);
            else {
              setTaskCreation(false);
              setTaskView(view);
              setServerOpen(true);
            }
          }}
        />
      )}
      {aiSettings && !browserOnly && (
        <AISettings
          onClose={() => setAISettings(false)}
          onConfig={(c) => {
            setAI(c);
            if (!c.configured) setLive(false);
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Info size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
