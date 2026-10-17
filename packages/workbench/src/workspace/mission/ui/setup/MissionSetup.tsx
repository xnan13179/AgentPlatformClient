import { useState } from 'react';
import { Sparkles, Network, ShieldCheck, MessageSquare } from 'lucide-react';
export default function MissionSetup({ onStart }: {
    onStart: (scope: string, note: string) => string;
}) {
    const [scope, setScope] = useState('192.0.2.0/24'), [note, setNote] = useState(''), [error, setError] = useState('');
    return <div className="setup-area"><div className="setup-intro"><span className="eyebrow"><Sparkles size={15}/> TRACEGRID WORKSPACE</span><h1>看清网络。<br /><span>让安全行动更从容。</span></h1><p>从资产发现到证据分析，在一个清晰的工作空间里<br />与智能体一起理解网络、梳理风险。</p><div className="setup-capabilities"><span><Network size={16}/>实时拓扑</span><span><ShieldCheck size={16}/>证据分析</span><span><MessageSquare size={16}/>智能体协作</span></div></div>
                <form className="mission-setup" onSubmit={e => { e.preventDefault(); setError(onStart(scope, note)); }}><div className="setup-icon"><Network size={26}/></div><span className="eyebrow">START A MISSION</span><h2>开启网络任务</h2><p>设置任务范围，开始构建网络视图。</p><label>任务范围<input aria-label="任务范围" value={scope} onChange={e => setScope(e.target.value)} placeholder="192.0.2.0/24 或 192.0.2.10" required/></label><details><summary>补充主机配置 <span>可选</span></summary><label>配置备注<textarea aria-label="主机配置备注" value={note} onChange={e => setNote(e.target.value)} placeholder="系统、管理方式等非敏感信息"/><small>本机保存，请勿填写密码或密钥</small></label></details>{error && <p className="mission-error" role="alert">{error}</p>}<button className="accent-button" type="submit">开始任务 →</button></form>
            </div>;
}
