import { useEffect, useRef } from 'react';
import { Settings as SettingsIcon, X, Monitor, ShieldCheck } from 'lucide-react';
export default function Settings({ onClose, motion, onMotion }: {
    onClose: () => void;
    motion: boolean;
    onMotion: (value: boolean) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { const el = dialog.current; el?.showModal(); return () => { el?.close(); }; }, []);
    return <dialog ref={dialog} className="settings-dialog" onCancel={onClose} aria-labelledby="settings-title"><header><div><SettingsIcon size={20}/><h2 id="settings-title">设置</h2></div><button aria-label="关闭设置" onClick={onClose}><X size={17}/></button></header><section><div className="settings-section-title"><Monitor size={16}/>外观与交互</div><label className="settings-row"><span><strong>拓扑与时间轴动画</strong><small>流动连线、事件脉冲与动态轨道</small></span><input type="checkbox" role="switch" aria-label="拓扑与时间轴动画" checked={motion} onChange={e => onMotion(e.target.checked)}/></label><div className="settings-row"><span><strong>侧栏调整</strong><small>拖动左右边缘调宽，达到阈值自动收起</small></span></div></section><section><div className="settings-section-title"><ShieldCheck size={16}/>执行与数据来源</div><p>当前工作空间使用本地合成资产和事件样例，未执行真实网络探测、漏洞验证或部署。事件链是待复核的候选关联，完整来源和证据保留在任务记录中。</p><p>全流程执行仅推进当前任务；暂停、恢复和历史回放保留已有记录。</p></section><footer><strong>TraceGrid</strong><span>安全分析工作空间</span></footer></dialog>;
}
