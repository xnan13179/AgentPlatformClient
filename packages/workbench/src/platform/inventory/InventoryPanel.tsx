import { useState } from "react";
import type {
  InventoryRequest,
  InventoryView,
  ServerRun,
} from "../../../../contracts/src/server-run";
import { RunClient } from "../../../../api-client/src/run-client.mjs";
import "./inventory.css";

type Preview = {
  targets: string[];
  executionPoint: string;
  capabilities: string[];
  gaps: string[];
};
export function InventoryStart({
  client,
  task,
  disabled,
  onBusy,
  onRun,
  expanded = false,
}: {
  client: RunClient | null;
  task: { id: string; title: string };
  disabled: boolean;
  onBusy: (value: boolean) => void;
  onRun: (run: ServerRun) => void;
  expanded?: boolean;
}) {
  const [targets, setTargets] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [prepared, setPrepared] = useState<{
      body: InventoryRequest;
      preview: Preview;
    } | null>(null),
    [notice, setNotice] = useState(
      "读取运行采集服务的 Windows 电脑已有的网卡、路由和邻居记录。填写允许保存的 IP 或网段；只保留范围内的信息。",
    );
  async function preview() {
    if (!client) return;
    onBusy(true);
    setConfirmed(false);
    try {
      const body: InventoryRequest = {
        requestId: crypto.randomUUID(),
        conversationId: task.id,
        title: task.title,
        targets: targets
          .trim()
          .split(/[\s,，]+/)
          .filter(Boolean),
      };
      setPrepared({ body, preview: await client.previewInventory(body) });
      setNotice("核对采集位置与保存范围后启动。");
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
      onRun(await client.createInventory(prepared.body));
    } catch (e) {
      setNotice((e as Error).message + "；可使用相同任务编号重试。");
    } finally {
      onBusy(false);
    }
  }
  return (
    <details
      className="collection-start inventory-start"
      open={expanded || undefined}
    >
      <summary>Windows 本机网络采集</summary>
      <p>{notice}</p>
      <label>
        允许保存的 IPv4 / 小网段
        <textarea
          aria-label="本机采集保存范围"
          value={targets}
          disabled={disabled}
          placeholder="填写授权范围；仅保存范围内记录，不向这些地址发起探测"
          onChange={(e) => {
            setTargets(e.target.value);
            setPrepared(null);
            setConfirmed(false);
          }}
        />
      </label>
      <button
        disabled={disabled || !targets.trim()}
        onClick={() => void preview()}
      >
        检查范围并预览
      </button>
      {prepared && (
        <div className="collection-preview inventory-preview">
          <strong>{prepared.preview.executionPoint}</strong>
          <p>{prepared.preview.capabilities.join(" → ")}</p>
          <pre>{prepared.preview.targets.join("\n")}</pre>
          {prepared.preview.gaps.map((g) => (
            <p key={g}>· {g}</p>
          ))}
          <label className="collection-choice">
            <input
              type="checkbox"
              aria-label="确认本机保存范围"
              checked={confirmed}
              disabled={disabled}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            确认以上采集机器与保存范围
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
    </details>
  );
}

export function InventoryProgress({
  value,
  compact = false,
  onRetry,
  disabled = false,
}: {
  value: InventoryView;
  compact?: boolean;
  onRetry?: (stepId: string) => void;
  disabled?: boolean;
}) {
  const statuses = {
      running: "正在读取",
      paused: "已暂停",
      completed: "采集结束",
      partial: "已结束 · 存在缺口",
      cancelled: "已取消",
    },
    steps = {
      pending: "待执行",
      running: "读取中",
      completed: "已保存",
      failed: "失败",
    };
  return (
    <details className="inventory-progress" open={compact ? undefined : true}>
      <summary>
        Windows 网络采集 · {statuses[value.status]} · {value.processed}/
        {value.total} 步
      </summary>
      <p>{value.executionPoint}</p>
      <div className="job-track">
        <i style={{ width: (value.processed / value.total) * 100 + "%" }} />
      </div>
      <div className="inventory-steps">
        {value.steps.map((step) => (
          <article key={step.id}>
            <header>
              <strong>{step.title}</strong>
              <span className={"plan-state " + step.status}>
                {steps[step.status]} · {step.records.length} 条
              </span>
            </header>
            {step.observedAt && (
              <small>
                {new Date(step.observedAt).toLocaleTimeString("zh-CN", {
                  hour12: false,
                })}{" "}
                · 第 {step.attempts} 次
              </small>
            )}
            {step.error && <p className="inventory-error">{step.error}</p>}
            {step.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
            {!!step.records.length && (
              <details>
                <summary>查看采集记录</summary>
                <div className="inventory-records">
                  {step.records.slice(0, 40).map((record, index) => (
                    <div key={index}>
                      {Object.entries(record).map(([key, value]) => (
                        <span key={key}>
                          <b>
                            {(
                              {
                                interface: "接口",
                                ip: "IPv4",
                                mac: "MAC",
                                subnet: "网段",
                                name: "网卡",
                                destination: "目的网段",
                                nextHop: "下一跳",
                                metric: "度量",
                                observer: "观测设备",
                                state: "缓存状态",
                                id: "证据 ID",
                              } as Record<string, string>
                            )[key] || key}
                          </b>{" "}
                          {String(value)}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                {step.records.length > 40 && (
                  <p>
                    显示前 40 / {step.records.length}{" "}
                    条，完整记录可导出报告查看。
                  </p>
                )}
              </details>
            )}
            {step.status === "failed" &&
              onRetry &&
              value.status !== "cancelled" && (
                <button
                  disabled={
                    disabled || !!value.activeStep || step.attempts >= 3
                  }
                  onClick={() => onRetry(step.id)}
                >
                  仅重试{step.title}
                </button>
              )}
          </article>
        ))}
      </div>
    </details>
  );
}
