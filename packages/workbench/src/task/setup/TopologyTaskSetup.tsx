import { useState, type ReactNode } from "react";
import { browserOnly } from "../../runtime";
import "./task-setup.css";
export type ImportPreview = {
  assets: number;
  relations: number;
  warnings: string[];
  apply: () => void;
};
type Mode = "tcp" | "local" | "agent";
export default function TopologyTaskSetup({
  connection,
  connected,
  online,
  previewImport,
  blocked,
  busy,
}: {
  connection: ReactNode;
  connected: boolean;
  online: (mode: Mode) => ReactNode;
  previewImport: (file: File) => Promise<ImportPreview>;
  blocked: boolean;
  busy: boolean;
}) {
  const [goal, setGoal] = useState<Mode | "file" | "">("");
  const [preview, setPreview] = useState<ImportPreview | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const locked = busy || loading;
  async function load(file?: File) {
    if (!file) return;
    setPreview(null);
    setError("");
    setLoading(true);
    try {
      setPreview(await previewImport(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  if (blocked)
    return (
      <p role="status">
        当前任务正在执行。请先查看任务并暂停或结束，再从左侧“新建任务”开始另一项检查。已有结果会保留。
      </p>
    );
  const titles = {
    tcp: "检查设备或网段",
    local: "读取平台电脑的网络信息",
    agent: "读取已接入电脑的网络信息",
    file: "导入已有数据",
  };
  return (
    <section className="task-setup" aria-label="拓扑任务配置">
      <ol className="setup-steps">
        <li aria-current={!goal ? "step" : undefined}>1 选择目标</li>
        <li aria-current={goal ? "step" : undefined}>2 设置并确认</li>
        <li>3 查看结果</li>
      </ol>
      {!goal ? (
        <>
          <h3>这次你想做什么？</h3>
          <div className="setup-cards task-setup-options">
            <button
              disabled={browserOnly || locked}
              onClick={() => setGoal("tcp")}
            >
              <strong>检查设备或网段</strong>
              <span>填写 IP 或网段，检查设备端口是否可连接</span>
            </button>
            <button
              disabled={browserOnly || locked}
              onClick={() => setGoal("local")}
            >
              <strong>读取平台电脑的网络信息</strong>
              <span>读取运行采集服务的 Windows 电脑：网卡、路由和邻居记录</span>
            </button>
            <button
              disabled={browserOnly || locked}
              onClick={() => setGoal("agent")}
            >
              <strong>读取已接入电脑的网络信息</strong>
              <span>选择管理员已接入的 Windows 电脑，获取它看到的网络</span>
            </button>
            <button disabled={locked} onClick={() => setGoal("file")}>
              <strong>导入已有数据</strong>
              <span>从资产与连接记录文件生成拓扑，无需连接平台</span>
            </button>
          </div>
          {browserOnly && (
            <p>网页版参考入口支持文件导入。在线检查请使用 Windows 客户端。</p>
          )}
        </>
      ) : (
        <>
          <div className="setup-section-title">
            <button
              disabled={locked}
              onClick={() => {
                setGoal("");
                setPreview(null);
                setError("");
              }}
            >
              ← 重新选择
            </button>
            <h3>{titles[goal]}</h3>
          </div>
          {goal === "file" ? (
            <fieldset disabled={locked}>
              <legend>选择文件并核对内容</legend>
              <label>
                资产与连接记录（JSON，最大 2 MB）
                <input
                  aria-label="拓扑任务数据文件"
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    void load(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <p>先预览，确认后才替换当前任务的拓扑。其他独立任务不受影响。</p>
              {loading && <p role="status">正在读取文件…</p>}
              {error && (
                <p role="alert">
                  无法导入：{error}。请检查文件格式后重新选择。
                </p>
              )}
              {preview && (
                <div className="task-setup-preview">
                  <strong>
                    {preview.assets} 台资产 · {preview.relations} 条关系
                  </strong>
                  {preview.warnings.length > 0 && (
                    <ul>
                      {preview.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  )}
                  <button className="primary" onClick={() => preview.apply()}>
                    确认导入并查看拓扑
                  </button>
                </div>
              )}
            </fieldset>
          ) : (
            <>
              {!connected ? (
                <div className="setup-connection">
                  <h3>先连接平台，即可继续</h3>
                  <p>
                    填写安装人员提供的平台地址与访问令牌。本机安装通常使用下方默认地址。连接后会显示对应的检查参数。
                  </p>
                  {connection}
                </div>
              ) : (
                <>
                  <p className="setup-ready">
                    ● 平台已连接 ·
                    先核对范围，确认后自动执行。运行中可暂停，结果会逐步保存。
                  </p>
                  {online(goal)}
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
