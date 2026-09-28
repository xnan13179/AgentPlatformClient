import { useEffect, useState } from "react";
import type {
  AgentView,
  AgentInventoryRequest,
  ServerRun,
} from "../../../../contracts/src/server-run";
import { RunClient } from "../../../../api-client/src/run-client.mjs";
import "./agents.css";

type Enrollment = {
  requestId: string;
  name: string;
  targets: string[];
  enrollmentSecret: string;
};
type Prepared = {
  body: AgentInventoryRequest;
  preview: {
    executionPoint: string;
    targets: string[];
    capabilities: string[];
    gaps: string[];
  };
};
const labels = {
  pending: "等待接入",
  expired: "接入码已过期",
  online: "在线",
  offline: "离线",
  revoked: "已撤销",
};
const quote = (value: string) => "'" + value.replaceAll("'", "''") + "'";
const split = (value: string) =>
  value
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);

export default function AgentPanel({
  client,
  task,
  disabled,
  canStart,
  onBusy,
  onRun,
  expanded = false,
  manage = true,
}: {
  manage?: boolean;
  client: RunClient | null;
  task: { id: string; title: string };
  disabled: boolean;
  canStart: boolean;
  onBusy: (value: boolean) => void;
  onRun: (run: ServerRun) => void;
  expanded?: boolean;
}) {
  const [agents, setAgents] = useState<AgentView[]>([]),
    [name, setName] = useState("Windows 采集节点"),
    [scope, setScope] = useState(""),
    [selected, setSelected] = useState(""),
    [targets, setTargets] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null),
    [created, setCreated] = useState(false),
    [showCode, setShowCode] = useState(false),
    [prepared, setPrepared] = useState<Prepared | null>(null),
    [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState(
    "查看已接入的电脑。创建任务时选择在线电脑，即可读取它的网络信息。",
  );
  useEffect(() => {
    setAgents([]);
    setEnrollment(null);
    setCreated(false);
    setPrepared(null);
    setConfirmed(false);
    setShowCode(false);
    if (!client) return;
    let alive = true,
      running = false;
    async function refresh() {
      if (running) return;
      running = true;
      try {
        const next = await client!.agents();
        if (alive) setAgents(next);
      } catch {
        if (alive)
          setNotice("节点状态暂时无法刷新；保留已显示信息，请检查连接。");
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 4000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [client]);
  async function create() {
    if (!client) return;
    onBusy(true);
    try {
      const body = enrollment || {
        requestId: crypto.randomUUID(),
        name: name.trim(),
        targets: split(scope),
        enrollmentSecret: Array.from(
          crypto.getRandomValues(new Uint8Array(32)),
          (n) => n.toString(16).padStart(2, "0"),
        ).join(""),
      };
      setEnrollment(body);
      await client.createAgent(body);
      setCreated(true);
      setAgents(await client.agents());
      setNotice(
        "接入身份已创建。接入码有效 15 分钟，只在当前面板保留，请在目标机器完成注册。",
      );
    } catch (e) {
      setNotice((e as Error).message + "；可使用原接入编号重试。");
    } finally {
      onBusy(false);
    }
  }
  async function revoke(agent: AgentView) {
    if (
      !client ||
      !window.confirm(
        "撤销 " + agent.name + " 的身份并暂停其未完成任务？已保存的数据保留。",
      )
    )
      return;
    onBusy(true);
    try {
      await client.revokeAgent(agent.id);
      setAgents(await client.agents());
      setPrepared(null);
      if (enrollment?.requestId === agent.id) {
        setEnrollment(null);
        setCreated(false);
      }
      setNotice("身份已撤销，该 Agent 将无法领取任务或回传结果。");
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      onBusy(false);
    }
  }
  async function preview() {
    if (!client) return;
    onBusy(true);
    setConfirmed(false);
    try {
      const body = {
        requestId: crypto.randomUUID(),
        conversationId: task.id,
        title: task.title,
        agentId: selected,
        targets: split(targets),
      };
      setPrepared({ body, preview: await client.previewAgentInventory(body) });
      setNotice("核对所选机器、采集能力与保存范围。");
    } catch (e) {
      setPrepared(null);
      setNotice((e as Error).message);
    } finally {
      onBusy(false);
    }
  }
  async function start() {
    if (!client || !prepared || !confirmed) return;
    onBusy(true);
    try {
      onRun(await client.createAgentInventory(prepared.body));
      setNotice("任务已排队，所选电脑会逐步回传结果。");
    } catch (e) {
      setNotice((e as Error).message + "；可使用原任务编号重试。");
    } finally {
      onBusy(false);
    }
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("已复制，请仅在目标机器的 Agent 注册界面使用。");
    } catch {
      setNotice("无法写入剪贴板，请手动选择并复制。");
    }
  }
  return (
    <details
      className="collection-start agent-panel"
      open={expanded || undefined}
    >
      <summary>
        已接入的采集电脑{" "}
        <span>{agents.filter((a) => a.status === "online").length} 在线</span>
      </summary>
      <p role="status">{notice}</p>
      {manage && (
        <div className="agent-list">
          {agents.map((agent) => (
            <article key={agent.id}>
              <div>
                <strong>{agent.name}</strong>
                <span className={"agent-status " + agent.status}>
                  {labels[agent.status]}
                </span>
              </div>
              <small>
                {agent.hostname || "尚未注册机器"} · {agent.id.slice(0, 8)}
              </small>
              <p>{agent.targets.join("、")}</p>
              <small>
                {agent.lastSeenAt
                  ? "最近心跳 " +
                    new Date(agent.lastSeenAt).toLocaleTimeString("zh-CN", {
                      hour12: false,
                    })
                  : "接入码到期 " +
                    new Date(agent.enrollmentExpiresAt).toLocaleTimeString(
                      "zh-CN",
                      { hour12: false },
                    )}
              </small>
              {agent.status !== "revoked" && (
                <button disabled={disabled} onClick={() => void revoke(agent)}>
                  撤销身份
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      {!agents.length && (
        <p>暂无可用采集电脑。请联系管理员在“设置 → 采集电脑”中完成接入。</p>
      )}
      {manage && (
        <details className="agent-enroll-form">
          <summary>接入新机器</summary>
          <label>
            节点名称
            <input
              aria-label="Agent 名称"
              maxLength={80}
              disabled={disabled || !!enrollment}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            授权保存范围
            <textarea
              aria-label="Agent 授权范围"
              disabled={disabled || !!enrollment}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder="IPv4 或小网段；需属于服务端授权白名单"
            />
          </label>
          <button
            disabled={disabled || !name.trim() || !scope.trim() || created}
            onClick={() => void create()}
          >
            {enrollment ? "重试创建接入身份" : "创建接入身份"}
          </button>
          {enrollment && (
            <div className="agent-enrollment">
              <label>
                Agent ID
                <input
                  aria-label="Agent ID"
                  readOnly
                  value={enrollment.requestId}
                />
              </label>
              {created && (
                <>
                  <label>
                    一次性接入码
                    <input
                      aria-label="Agent 接入码"
                      readOnly
                      autoComplete="off"
                      type={showCode ? "text" : "password"}
                      value={enrollment.enrollmentSecret}
                    />
                  </label>
                  <div className="agent-actions">
                    <button onClick={() => setShowCode(!showCode)}>
                      {showCode ? "隐藏接入码" : "显示接入码"}
                    </button>
                    <button
                      onClick={() => void copy(enrollment.enrollmentSecret)}
                    >
                      复制接入码
                    </button>
                    <button onClick={() => void copy(enrollment.requestId)}>
                      复制 Agent ID
                    </button>
                  </div>
                  <p>
                    在目标机器运行下方命令，按提示粘贴接入码；注册完成后运行
                    run。关闭此面板会清除显示的接入码。
                  </p>
                  <pre>{`.\\honeyagent-agent.exe enroll --server ${quote(client?.base || "")} --id ${quote(enrollment.requestId)}\n.\\honeyagent-agent.exe run`}</pre>
                </>
              )}
              <button
                disabled={disabled}
                onClick={() => {
                  setEnrollment(null);
                  setCreated(false);
                  setShowCode(false);
                  setNotice(
                    "已清除当前显示的接入码；服务端身份仍保留，可在列表撤销。",
                  );
                }}
              >
                清除当前接入信息
              </button>
            </div>
          )}
        </details>
      )}
      {canStart && (
        <div className="agent-start">
          <h3>选择电脑与保存范围</h3>
          <label>
            执行机器
            <select
              aria-label="采集 Agent"
              value={selected}
              disabled={disabled}
              onChange={(e) => {
                setSelected(e.target.value);
                setTargets(
                  agents
                    .find((a) => a.id === e.target.value)
                    ?.targets.join("\n") || "",
                );
                setPrepared(null);
                setConfirmed(false);
              }}
            >
              <option value="">选择在线节点</option>
              {agents
                .filter((a) => a.status === "online")
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {a.hostname}
                  </option>
                ))}
            </select>
          </label>
          <label>
            本次保存范围
            <textarea
              aria-label="Agent 采集范围"
              value={targets}
              disabled={disabled}
              onChange={(e) => {
                setTargets(e.target.value);
                setPrepared(null);
                setConfirmed(false);
              }}
            />
          </label>
          <button
            disabled={disabled || !selected || !targets.trim()}
            onClick={() => void preview()}
          >
            检查范围并预览
          </button>
          {prepared && (
            <div className="collection-preview agent-preview">
              <strong>{prepared.preview.executionPoint}</strong>
              <p>{prepared.preview.capabilities.join(" → ")}</p>
              <pre>{prepared.preview.targets.join("\n")}</pre>
              {prepared.preview.gaps.map((g) => (
                <p key={g}>· {g}</p>
              ))}
              <label className="collection-choice">
                <input
                  aria-label="确认 Agent 采集范围"
                  type="checkbox"
                  checked={confirmed}
                  disabled={disabled}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                确认执行机器与保存范围
              </label>
              <button
                className="primary"
                disabled={disabled || !confirmed}
                onClick={() => void start()}
              >
                确认并开始读取
              </button>
            </div>
          )}
        </div>
      )}
    </details>
  );
}
