import { useEffect, useRef, useState } from 'react';
import { Settings as SettingsIcon, X, Monitor, ShieldCheck } from 'lucide-react';
import ConnectionSettings from './ConnectionSettings';
import ModelSettings from './ModelSettings';
import './settings.css';
export default function Settings({ onClose, motion, onMotion }: {
    onClose: () => void;
    motion: boolean;
    onMotion: (value: boolean) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [connectionVersion, setConnectionVersion] = useState(0);
    useEffect(() => { const el = dialog.current; el?.showModal(); return () => { el?.close(); }; }, []);
    return <dialog ref={dialog} className="settings-dialog" onCancel={onClose} aria-labelledby="settings-title"><header><div><SettingsIcon size={20}/><h2 id="settings-title">设置</h2></div><button aria-label="关闭设置" onClick={onClose}><X size={17}/></button></header>
        <ConnectionSettings onSaved={() => setConnectionVersion(value => value + 1)}/><ModelSettings key={connectionVersion}/>
        <section><div className="settings-section-title"><Monitor size={16}/>外观与交互</div><label className="settings-row"><span><strong>拓扑与时间轴动画</strong><small>流动连线、事件脉冲与动态轨道</small></span><input type="checkbox" role="switch" aria-label="拓扑与时间轴动画" checked={motion} onChange={e => onMotion(e.target.checked)}/></label></section>
        <section><div className="settings-section-title"><ShieldCheck size={16}/>执行与证据</div><p>模型拆解目标、选择工具，工具在采集 Agent 上执行并返回证据，模型据此安排后续体检和生成结果。每项 AI 决策会保留执行依据。缓存线索与实际响应分别计数；未确认在线不代表任务仍在等待确认。</p></section>
        <footer><strong>TraceGrid</strong><span>安全分析工作空间</span></footer></dialog>;
}
