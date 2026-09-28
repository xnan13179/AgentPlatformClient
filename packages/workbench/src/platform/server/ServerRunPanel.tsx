import TaskProgress from "../../task/progress/TaskProgress";
import { browserOnly } from "../../runtime";
import type { ReactNode } from "react";
import TopologyTaskSetup, { type ImportPreview } from "../../task/setup/TopologyTaskSetup";
import AgentPanel from "../agent/AgentPanel";
import { InventoryStart, InventoryProgress } from "../inventory/InventoryPanel";
import { CollectionStart, CollectionProgress } from "../collection/CollectionPanel";
import { useEffect, useRef, useState } from "react";
import {
  X,
  Server,
  RefreshCw,
  Play,
  Pause,
  Square,
  Upload,
} from "lucide-react";
import {
  ApiError,
  RunClient,
  normalizeServerUrl,
} from "../../../../api-client/src/run-client.mjs";
import type { ExecutionPlan } from "../../../../contracts/src/execution";
import type {
  RemoteBinding,
  ServerRun,
  RunCommand,
} from "../../../../contracts/src/server-run";
import type { Task } from "../../task/state/taskModel";
import { jobLabels } from "../../task/ui/JobPanel";
import { planToJob } from "../../task/state/plan";
import ObservationControls from "../observation/ObservationControls";

const stepLabels: Record<string, string> = {
  pending: "待执行",
  running: "执行中",
  waiting_manual: "等待结果",
  completed: "演示完成",
  reported: "人工提交",
  reused: "复用结果",
  skipped: "已跳过",
  failed: "失败",
};

export default function ServerRunPanel({
  open,
  onClose,
  task,
  plan,
  binding,
  onBinding,
  creation = false,
  onPreviewImport,
  localControls,
  dataSummary,
  view = "task",
  onView,
  onCreate,
}: {
  dataSummary: string;
  view?: "task" | "connection" | "nodes" | "demo";
  onView: (view: "task" | "connection" | "nodes" | "demo") => void;
  onCreate: () => void;
  open: boolean;
  onClose: () => void;
  task: Task;
  plan: ExecutionPlan;
  binding: RemoteBinding | null;
  onBinding: (b: RemoteBinding | null) => void;
  creation?: boolean;
  localControls?: ReactNode;
  onPreviewImport?: (file: File) => Promise<ImportPreview>;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    api = useRef<RunClient | null>(null),
    latest = useRef(binding),
    publish = useRef(onBinding);
  latest.current = binding;
  publish.current = onBinding;
  const [url, setUrl] = useState(binding?.serverUrl || "http://127.0.0.1:8000"),
    [token, setToken] = useState(""),
    [connected, setConnected] = useState(false),
    [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(
      "连接后可以创建检查，或继续查看已保存的结果。访问令牌仅用于当前客户端会话。",
    ),
    [stream, setStream] = useState("未连接"),
    [worker, setWorker] = useState(false),
    [history, setHistory] = useState<ServerRun[]>([]);
  const [stepId, setStepId] = useState("services"),
    [choice, setChoice] = useState("manual"),
    [reason, setReason] = useState(""),
    [pendingCommand, setPendingCommand] = useState<RunCommand | null>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  function accept(run: ServerRun, base = api.current?.base || url) {
    if (
      run.conversationId !== task.id ||
      !["demo", "tcp-connect", "windows-local", "windows-agent"].includes(
        run.plan.executor,
      ) ||
      run.plan.steps.length !== 6
    )
      throw Error("返回的运行与当前任务不匹配。");
    if (
      run.plan.executor === "demo" &&
      (run.plan.scope.length !== plan.scope.length ||
        run.plan.scope.some((target) => !plan.scope.includes(target)))
    )
      throw Error("运行范围与当前资产集不同，请回到原任务查看。");
    const current = latest.current;
    if (current?.run.id === run.id && current.run.revision > run.revision)
      return;
    const next = {
      serverUrl: base,
      run: {
        ...run,
        inventory:
          run.inventory ||
          (current?.run.id === run.id ? current.run.inventory : undefined),
        collection:
          run.collection ||
          (current?.run.id === run.id ? current.run.collection : undefined),
        topology:
          run.topology ||
          (current?.run.id === run.id ? current.run.topology : undefined),
      },
    };
    latest.current = next;
    publish.current(next);
  }
  useEffect(() => {
    if (!connected || !binding || !api.current) return;
    const client = api.current,
      id = binding.run.id,
      controller = new AbortController();
    let alive = true,
      refreshing = false,
      cursor = binding.run.plan.events.at(-1)?.sequence || 0;
    const refresh = async () => {
      if (refreshing || !alive) return;
      refreshing = true;
      try {
        const current: ServerRun = await client.get(id);
        if (alive) {
          accept(current, client.base);
          setStream("已同步");
        }
      } catch (e) {
        if (alive) setStream("连接中断 · 保留最后快照");
      } finally {
        refreshing = false;
      }
    };
    const health = async () => {
      try {
        const status = await client.worker();
        if (alive) setWorker(status.online);
      } catch {
        if (alive) setWorker(false);
      }
    };
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        if (controller.signal.aborted) {
          resolve();
          return;
        }
        const finish = () => {
          clearTimeout(timer);
          controller.signal.removeEventListener("abort", finish);
          resolve();
        };
        const timer = setTimeout(finish, ms);
        controller.signal.addEventListener("abort", finish, { once: true });
      });
    void (async () => {
      let delay = 1000;
      while (alive) {
        try {
          await refresh();
          await client.watch(
            id,
            cursor,
            async (event: { sequence: number }) => {
              if (event.sequence > cursor) {
                await refresh();
                cursor = event.sequence;
              }
            },
            controller.signal,
          );
          delay = 1000;
        } catch {
          if (alive) setStream("正在重连 · 任务由服务端继续执行");
        }
        if (alive) {
          await sleep(delay);
          delay = Math.min(delay * 2, 10000);
        }
      }
    })();
    void health();
    const poll = setInterval(() => {
        void refresh();
      }, 2000),
      heartbeat = setInterval(() => {
        void health();
      }, 5000);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(poll);
      clearInterval(heartbeat);
    };
  }, [connected, binding?.run.id, binding?.serverUrl]);
  async function connect() {
    setBusy(true);
    try {
      const client = new RunClient(url, token);
      const health = await client.worker();
      const runs: ServerRun[] = await client.list(task.id);
      api.current = client;
      setHistory(runs);
      setWorker(health.online);
      if (binding) {
        if (client.base !== binding.serverUrl)
          throw Error("已绑定运行属于另一个服务地址，请先解除关联。");
        accept(await client.get(binding.run.id), client.base);
      }
      setConnected(true);
      setStream("已连接 · 等待任务");
      setNotice("连接成功。现在可以新建检查任务，或恢复查看已有结果。");
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!api.current) return;
    setBusy(true);
    try {
      const run: ServerRun = await api.current.create({
        conversationId: task.id,
        title: task.title,
        plan,
      });
      accept(run);
      onView("task");
      setNotice("已提交。关闭窗口或退出客户端，任务仍由服务端执行。");
    } catch (e) {
      setNotice((e as Error).message + "；可用相同计划重试，不会重复创建。");
    } finally {
      setBusy(false);
    }
  }
  async function execute(
    action: RunCommand["action"],
    extra: Partial<RunCommand> = {},
    retry = false,
  ) {
    if (!api.current || !latest.current) return;
    setBusy(true);
    let body = pendingCommand;
    try {
      if (!retry) {
        const current: ServerRun = await api.current.get(latest.current.run.id);
        accept(current);
        body = {
          requestId: crypto.randomUUID(),
          expectedVersion: current.revision,
          action,
          ...extra,
        };
        setPendingCommand(body);
      }
      if (!body) return;
      const result = await api.current.command(latest.current.run.id, body);
      accept(result.run);
      setPendingCommand(null);
      setNotice(
        result.replayed
          ? "已确认上次操作成功，未重复执行。"
          : "操作已确认，服务端状态已更新。",
      );
    } catch (e) {
      setNotice((e as Error).message);
      if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
        setPendingCommand(null);
        try {
          accept(await api.current.get(latest.current!.run.id));
        } catch {}
      } else
        setNotice("结果尚未确认。请重试上次操作；相同操作编号不会重复执行。");
    } finally {
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw Error("结果文件不能超过 2 MB。");
      await execute("evidence", {
        stepId,
        evidence: JSON.parse(await file.text()),
      });
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  function template() {
    const content = {
      kind: stepId,
      targets: plan.scope,
      observedAt: new Date().toISOString(),
      source: "请填写工具或检查人",
      summary: "请填写实际结果",
      records: plan.scope.map((target) => ({
        target,
        ...(stepId === "services"
          ? { ports: [] }
          : stepId === "discovery"
            ? { name: "请填写资产名" }
            : { result: "请填写实际结果" }),
      })),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(content, null, 2)], {
        type: "application/json",
      }),
    );
    a.download = stepId + "-结果模板.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  useEffect(() => {
    const candidates =
      binding?.run.plan.steps.filter((s) =>
        ["pending", "waiting_manual"].includes(s.status),
      ) || [];
    if (candidates.length && !candidates.some((s) => s.id === stepId))
      setStepId(candidates[0].id);
  }, [binding?.run.revision, stepId]);
  const run = binding?.run,
    job = run
      ? {
          ...planToJob(run.plan),
          ...(run.inventory
            ? {
                progress: Math.round(
                  (run.inventory.processed / run.inventory.total) * 100,
                ),
              }
            : {}),
          ...(run.collection
            ? {
                progress: Math.round(
                  (run.collection.processed / run.collection.targets.length) *
                    100,
                ),
              }
            : {}),
        }
      : null,
    editable =
      run?.plan.steps.filter((s) =>
        ["pending", "waiting_manual"].includes(s.status),
      ) || [],
    disabled = busy || !connected || !!pendingCommand;
  const creating = creation && !binding;
  const title = creating
    ? "新建拓扑任务"
    : {
        task: "查看任务",
        connection: "平台连接",
        nodes: "采集电脑",
        demo: "演示与试用",
      }[view];
  const connection = (
    <>
      <div className="server-connection">
        <label>
          服务地址
          <input
            aria-label="服务端地址"
            disabled={connected}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <label>
          访问令牌
          <input
            aria-label="服务端令牌"
            type="password"
            autoComplete="off"
            disabled={connected}
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={busy || !token}
          onClick={() =>
            connected
              ? (setConnected(false),
                (api.current = null),
                setStream("已断开 · 保留最后快照"))
              : void connect()
          }
        >
          {connected ? "断开查看连接" : "连接服务端"}
        </button>
      </div>
      <div className="server-badges">
        <span className={"dot " + (connected ? "green" : "gray")} />
        {connected ? stream : "未连接 · 需要令牌恢复同步"}
        <span className={"dot " + (connected && worker ? "green" : "amber")} />
        {connected && worker ? "采集服务在线" : "采集服务尚未就绪"}
      </div>
      <p className="server-notice" role="status">
        {notice}
      </p>
    </>
  );
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className="plan-dialog server-dialog"
      onCancel={onClose}
    >
      <div className="modal-title">
        <div>
          <span className="eyebrow">TOPOLOGY WORKSPACE</span>
          <h2>
            <Server size={21} /> {title}
          </h2>
        </div>
        <button className="icon-button" aria-label="关闭任务" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <p className="dialog-description">
        {creating
          ? "选择本次要完成的检查，按提示设置并确认。"
          : view === "task"
            ? "查看当前结果、执行进度和下一步操作。"
            : view === "connection"
              ? "填写安装人员提供的信息。连接只影响结果同步，断开不会取消正在执行的任务。"
              : view === "nodes"
                ? "由管理员接入采集电脑；日常任务只需从已接入的电脑中选择。"
                : "使用已有数据体验任务流程，演示不会扫描网络。"}
      </p>
      {!creating && view === "task" && !binding && (
        <section className="task-empty">
          <h3>当前拓扑</h3>
          <p>{dataSummary}</p>
          <p>
            尚未启动在线检查。点击下方按钮，选择检查设备、读取电脑信息或导入文件。
          </p>
          <button className="primary" onClick={onCreate}>
            新建拓扑任务
          </button>
          {plan.status !== "draft" && (
            <p>
              本任务还有一项流程演示：
              <button onClick={() => onView("demo")}>查看演示进度</button>
            </p>
          )}
        </section>
      )}
      {!creating && view === "demo" && !binding && localControls}
      {!creating && view === "demo" && binding && (
        <section className="task-empty">
          <h3>当前任务已有关联的运行</h3>
          <p>请从左侧“新建任务”另开一项工作后体验演示，当前采集结果会保留。</p>
          <button onClick={() => onView("task")}>返回当前任务</button>
        </section>
      )}
      {!creating && !browserOnly && view === "connection" && (
        <>
          {connection}
          {history.length > 0 && (
            <div className="detail-section">
              <h3>当前任务的已保存运行</h3>
              {history.map((item) => (
                <button
                  className="wide-button"
                  key={item.id}
                  onClick={() => {
                    try {
                      accept(item);
                      onView("task");
                    } catch (e) {
                      setNotice((e as Error).message);
                    }
                  }}
                >
                  {item.title} · {jobLabels[item.plan.status]} ·{" "}
                  {item.id.slice(0, 8)}
                </button>
              ))}
            </div>
          )}
          <button onClick={() => onView("task")}>返回任务</button>
        </>
      )}
      {!creating && !browserOnly && view === "nodes" && (
        <>
          {!connected ? (
            <>
              <p>请先连接平台，再管理采集电脑。</p>
              <button onClick={() => onView("connection")}>设置平台连接</button>
            </>
          ) : (
            <AgentPanel
              client={open ? api.current : null}
              task={task}
              disabled={disabled}
              canStart={false}
              onBusy={setBusy}
              onRun={accept}
              expanded
            />
          )}
        </>
      )}
      {!creating && view === "task" && binding && !connected && (
        <p className="setup-connection">
          正在显示上次保存的结果。
          <button onClick={() => onView("connection")}>连接平台并同步</button>
        </p>
      )}
      {creating && onPreviewImport && (
        <TopologyTaskSetup
          connected={connected}
          busy={busy}
          blocked={
            !!binding ||
            ["running", "paused", "waiting_manual"].includes(plan.status)
          }
          previewImport={onPreviewImport}
          connection={connection}
          online={(mode) => {
            const props = {
              client: connected ? api.current : null,
              task,
              disabled,
              onBusy: setBusy,
              onRun: (run: ServerRun) => {
                accept(run);
                onView("task");
              },
            };
            return mode === "tcp" ? (
              <CollectionStart
                key={api.current?.base || "disconnected"}
                {...props}
              />
            ) : mode === "local" ? (
              <InventoryStart
                key={api.current?.base || "disconnected"}
                {...props}
                expanded
              />
            ) : (
              <AgentPanel
                {...props}
                manage={false}
                client={connected && open ? api.current : null}
                canStart={!binding}
                expanded
              />
            );
          }}
        />
      )}
      {!creating && !browserOnly && view === "demo" && !binding && (
        <details className="server-advanced">
          <summary>后台演示（联调使用）</summary>
          {!connected ? (
            <button onClick={() => onView("connection")}>设置平台连接</button>
          ) : (
            <button
              className="primary wide-button"
              disabled={busy || plan.status !== "draft"}
              onClick={() => void submit()}
            >
              提交演示计划到后台
            </button>
          )}
        </details>
      )}
      {!creating && view === "task" && run && job && (
        <>
          <p className="server-notice" role="status">
            {notice}
          </p>
          <div className="server-run-summary">
            <strong>
              {jobLabels[job.status]} · {job.progress}%
            </strong>
            <small>{connected ? stream : "离线查看 · 已保存的结果"}</small>
          </div>
          <div className="job-track">
            <i style={{ width: job.progress + "%" }} />
          </div>
          <div className="server-actions">
            <button
              disabled={
                disabled || ["completed", "cancelled"].includes(run.plan.status)
              }
              onClick={() =>
                void execute(
                  run.plan.status === "paused" ||
                    run.plan.status === "waiting_manual"
                    ? "resume"
                    : "pause",
                )
              }
            >
              {run.plan.status === "paused" ||
              run.plan.status === "waiting_manual" ? (
                <Play size={14} />
              ) : (
                <Pause size={14} />
              )}{" "}
              {run.plan.status === "paused" ||
              run.plan.status === "waiting_manual"
                ? "继续"
                : "暂停"}
            </button>
            <button
              disabled={
                disabled || ["completed", "cancelled"].includes(run.plan.status)
              }
              onClick={() => void execute("cancel")}
            >
              <Square size={14} />
              取消任务
            </button>
            {pendingCommand && (
              <button
                disabled={busy || !connected}
                className="primary"
                onClick={() => void execute(pendingCommand.action, {}, true)}
              >
                <RefreshCw size={14} />
                重试上次操作
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => {
                if (
                  !window.confirm(
                    "仅解除本机关联；未取消的服务端任务仍会继续。确定？",
                  )
                )
                  return;
                setPendingCommand(null);
                onBinding(null);
                latest.current = null;
                setNotice("本机关联已解除，服务端记录保留。");
              }}
            >
              解除本机关联
            </button>
          </div>
          {run.inventory && (
            <InventoryProgress
              value={run.inventory}
              disabled={disabled}
              onRetry={(stepId) => void execute("retry", { stepId })}
            />
          )}{" "}
          {run.collection && <CollectionProgress value={run.collection} />}
          {open && <TaskProgress plan={run.plan} run={run} />}
          <div className="server-steps">
            {run.plan.steps.map((s) => (
              <div key={s.id}>
                <strong>{s.title}</strong>
                <span className={"plan-state " + s.status}>
                  {run.plan.executor !== "demo" && s.status === "completed"
                    ? "采集步骤结束"
                    : stepLabels[s.status]}
                </span>
                {s.reason && <small>{s.reason}</small>}
              </div>
            ))}
          </div>
          {run.plan.executor === "demo" && editable.length > 0 && (
            <details className="server-manual">
              <summary>人工接管 / 补充结果</summary>
              <label>
                步骤
                <select
                  aria-label="服务端步骤"
                  value={stepId}
                  onChange={(e) => setStepId(e.target.value)}
                >
                  {editable.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                执行方式
                <select
                  aria-label="服务端执行方式"
                  value={choice}
                  onChange={(e) => setChoice(e.target.value)}
                >
                  <option value="manual">我来处理</option>
                  <option value="reuse">复用结果</option>
                  <option value="skip">按约束跳过</option>
                  <option value="agent">演示执行器</option>
                </select>
              </label>
              <input
                aria-label="服务端步骤原因"
                value={reason}
                maxLength={1000}
                placeholder="跳过需说明原因"
                onChange={(e) => setReason(e.target.value)}
              />
              <button
                disabled={
                  disabled ||
                  run.plan.status === "running" ||
                  !editable.some((s) => s.id === stepId)
                }
                onClick={() =>
                  void execute("configure", { stepId, choice, reason })
                }
              >
                保存步骤设置
              </button>
              <p>
                调整方式前先暂停。提交结果后，等待中的任务会继续；已暂停的任务仍保持暂停。
              </p>
              <button onClick={template}>下载结果格式</button>
              <label className="file-button">
                <Upload size={14} />
                提交结果
                <input
                  type="file"
                  accept=".json"
                  disabled={
                    disabled ||
                    !editable.some(
                      (s) =>
                        s.id === stepId &&
                        ["manual", "reuse"].includes(s.choice),
                    )
                  }
                  onChange={(e) => {
                    void upload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </details>
          )}
          <ObservationControls
            key={run.id}
            client={connected ? api.current : null}
            run={run}
            disabled={disabled}
            onRun={accept}
            onBusy={setBusy}
          />
          <div className="server-events">
            <h3>过程记录 · 可断线补拉</h3>
            {run.plan.events
              .slice(-30)
              .reverse()
              .map((e) => (
                <article key={e.id}>
                  <time>
                    {new Date(e.at).toLocaleTimeString("zh-CN", {
                      hour12: false,
                    })}{" "}
                    · #{e.sequence}
                  </time>
                  <p>{e.text}</p>
                </article>
              ))}
          </div>
        </>
      )}
    </dialog>
  );
}
