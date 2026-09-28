import { useEffect, useRef } from "react";
import { X, MessageSquare, Plug, Monitor, Play } from "lucide-react";
import "../task/setup/task-setup.css";
export default function PlatformSettings({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (view: "ai" | "connection" | "nodes" | "demo") => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="settings-dialog"
      aria-label="平台设置"
      onCancel={onClose}
    >
      <div className="modal-title">
        <h2>设置</h2>
        <button className="icon-button" aria-label="关闭设置" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <p>首次使用时连接平台。日常检查从“新建拓扑任务”开始。</p>
      <div className="setup-cards settings-cards">
        <button onClick={() => onSelect("ai")}>
          <MessageSquare />
          <strong>AI 设置</strong>
          <span>配置聊天模型和分析服务</span>
        </button>
        <button onClick={() => onSelect("connection")}>
          <Plug />
          <strong>平台连接</strong>
          <span>设置连接地址，恢复任务同步</span>
        </button>
        <button onClick={() => onSelect("nodes")}>
          <Monitor />
          <strong>采集电脑</strong>
          <span>接入和管理需要读取网络信息的电脑</span>
        </button>
        <button onClick={() => onSelect("demo")}>
          <Play />
          <strong>演示与试用</strong>
          <span>使用已有数据体验执行计划，不发起网络扫描</span>
        </button>
      </div>
    </dialog>
  );
}
