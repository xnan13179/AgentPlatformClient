import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import "./settings.css";
export default function BrowserSettings({
  onClose,
  view,
  onView,
  rightOpen,
  onRight,
  onDemo,
}: {
  onDemo: () => void;
  onClose: () => void;
  view: string;
  onView: (v: string) => void;
  rightOpen: boolean;
  onRight: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="settings-dialog"
      aria-label="网页版设置"
      onCancel={onClose}
    >
      <div className="modal-title">
        <div>
          <span className="eyebrow">PREFERENCES</span>
          <h2>界面设置</h2>
        </div>
        <button className="icon-button" aria-label="关闭设置" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      <div className="server-config-help">
        <h3>拓扑显示</h3>
        <div className="graph-view-toggle">
          <button
            aria-pressed={view === "2d"}
            className={view === "2d" ? "active" : ""}
            onClick={() => onView("2d")}
          >
            2D
          </button>
          <button
            aria-pressed={view === "3d"}
            className={view === "3d" ? "active" : ""}
            onClick={() => onView("3d")}
          >
            3D
          </button>
        </div>
        <p>
          <label>
            <input type="checkbox" checked={rightOpen} onChange={onRight} />{" "}
            显示右侧详情面板
          </label>
        </p>
        <h3>浏览器工作区</h3>
        <p>
          任务与界面偏好保存在当前浏览器。当前版本提供本地样例、部署预览与事件回放；在线
          AI 和业务执行由 B/S 服务接入。
        </p>
        <button onClick={onDemo}>演示与试用</button>
      </div>
    </dialog>
  );
}
