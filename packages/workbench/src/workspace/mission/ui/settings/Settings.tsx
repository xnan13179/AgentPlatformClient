import { useEffect, useRef } from 'react';
import { Settings as SettingsIcon, X, Monitor, ShieldCheck } from 'lucide-react';
export default function Settings({ onClose, motion, onMotion }: {
    onClose: () => void;
    motion: boolean;
    onMotion: (value: boolean) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => { const el = dialog.current; el?.showModal(); return () => { el?.close(); }; }, []);
    return <dialog ref={dialog} className="settings-dialog" onCancel={onClose} aria-labelledby="settings-title"><header><div><SettingsIcon size={20}/><h2 id="settings-title">设置</h2></div><button aria-label="关闭设置" onClick={onClose}><X size={17}/></button></header><section><div className="settings-section-title"><Monitor size={16}/>外观与交互</div><label className="settings-row"><span><strong>拓扑与时间轴动画</strong><small>流动连线、事件脉冲与动态轨道</small></span><input type="checkbox" role="switch" aria-label="拓扑与时间轴动画" checked={motion} onChange={e => onMotion(e.target.checked)}/></label><div className="settings-row"><span><strong>侧栏调整</strong><small>拖动左右边缘调宽，达到阈值自动收起</small></span></div></section><section><div className="settings-section-title"><ShieldCheck size={16}/>执行与数据来源</div><p>新任务连接独立的 Agent，默认检查网卡所在网段；输入单个 IP 时只检查这一台主机。采集与体检证据会交由私有配置中的模型中转站直接分析；模型密钥保存在 Agent 项目中。</p><p>主机发现结合邻居缓存、ICMP 与 TCP；邻居缓存不保证当前在线，端口可达不等于漏洞验证。暂停、恢复和历史回放保留已有记录。</p></section><footer><strong>TraceGrid</strong><span>安全分析工作空间</span></footer></dialog>;
}
