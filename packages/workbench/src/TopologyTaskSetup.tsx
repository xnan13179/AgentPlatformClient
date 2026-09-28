import { useState, type ReactNode } from "react";
import { browserOnly } from "./runtime";
import "./task-setup.css";
export type ImportPreview = {
  assets: number;
  relations: number;
  warnings: string[];
  apply: () => void;
};
export default function TopologyTaskSetup({
  connection,
  online,
  previewImport,
  blocked,
  busy,
}: {
  connection: ReactNode;
  online: (mode: "tcp" | "local" | "agent") => ReactNode;
  previewImport: (file: File) => Promise<ImportPreview>;
  blocked: boolean;
  busy: boolean;
}) {
  const [source, setSource] = useState<"file" | "online" | "">("");
  const [location, setLocation] = useState<"worker" | "agent" | "">("");
  const [method, setMethod] = useState<"tcp" | "local" | "">("");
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
        当前任务已有运行或正在执行。请从左侧新建独立任务后创建拓扑采集，当前结果会保留。
      </p>
    );
  const mode = location === "agent" ? "agent" : method || null;
  return (
    <section className="task-setup" aria-label="拓扑任务配置">
      <p>
        为当前独立任务配置数据来源。在线结果逐步保存和回传；导入文件不会发起扫描。
      </p>
      <fieldset disabled={locked}>
        <legend>1 · 数据来源</legend>
        <div className="task-setup-options">
          <button
            aria-pressed={source === "file"}
            onClick={() => {
              setSource("file");
              setError("");
            }}
          >
            导入已有数据
          </button>
          <button
            disabled={browserOnly}
            aria-pressed={source === "online"}
            onClick={() => {
              setSource("online");
              setPreview(null);
              setError("");
            }}
          >
            在线采集
          </button>
        </div>
        {browserOnly && (
          <p>网页版参考入口仅支持文件导入；在线采集请使用 Windows 客户端。</p>
        )}
      </fieldset>
      {source === "file" && (
        <fieldset disabled={locked}>
          <legend>2 · 文件预览与确认</legend>
          <label>
            资产与连接观测 JSON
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
          <p>
            文件不超过 2
            MB。确认后替换当前任务的本地拓扑，并通知关联模块更新资产引用。
          </p>
          {loading && <p role="status">正在校验文件…</p>}
          {error && <p role="alert">{error}</p>}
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
      )}
      {source === "online" && (
        <>
          <fieldset disabled={locked}>
            <legend>2 · 执行位置</legend>
            <div className="task-setup-options">
              <button
                aria-pressed={location === "worker"}
                onClick={() => {
                  setLocation("worker");
                  setMethod("");
                }}
              >
                服务端采集节点（Worker）
              </button>
              <button
                aria-pressed={location === "agent"}
                onClick={() => {
                  setLocation("agent");
                  setMethod("");
                }}
              >
                已接入的 Windows 电脑（Agent）
              </button>
            </div>
            <p>
              执行位置是实际读取信息或发起探测的机器，不一定是当前客户端电脑。
            </p>
          </fieldset>
          {location === "worker" && (
            <fieldset disabled={locked}>
              <legend>3 · 获取内容</legend>
              <div className="task-setup-options">
                <button
                  aria-pressed={method === "tcp"}
                  onClick={() => setMethod("tcp")}
                >
                  指定目标的 TCP 端口状态
                </button>
                <button
                  aria-pressed={method === "local"}
                  onClick={() => setMethod("local")}
                >
                  Worker 本机 Windows 网络信息
                </button>
              </div>
              {method === "local" && (
                <p>
                  要求 API 与 Worker 同机运行在
                  Windows，读取网卡、路由、邻居缓存，不主动探测填写的地址。
                </p>
              )}
              {method === "tcp" && (
                <p>
                  检查指定 IPv4 / CIDR 的 TCP 端口；不识别服务版本或物理连接。
                </p>
              )}
            </fieldset>
          )}
          {location === "agent" && (
            <fieldset>
              <legend>3 · 获取内容</legend>
              <p>
                采集所选 Windows 电脑的网卡、路由和邻居缓存。目前不提供 Agent
                TCP 扫描；具体机器在下方选择，未接入时可先注册。
              </p>
            </fieldset>
          )}
          {mode && (
            <>
              <fieldset>
                <legend>4 · 连接服务端</legend>
                {connection}
              </fieldset>
              <fieldset>
                <legend>5 · 参数、预检与确认</legend>
                <p>
                  修改参数后需重新预检。核对执行机器、范围和能力后才创建任务。
                </p>
                {online(mode)}
              </fieldset>
            </>
          )}
        </>
      )}
    </section>
  );
}
