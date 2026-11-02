import { useState } from 'react';
import { Sparkles, Network, ShieldCheck, MessageSquare, PlugZap } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { LocalAgentRequest } from '../../../../../../contracts/src/local-agent';

type Options = Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>;
export default function MissionSetup({ onStart }: {
    onStart: (scope: string, note: string, options?: Options) => Promise<string> | string;
}) {
    const [source, setSource] = useState<'agent' | 'demo'>('agent');
    const [mode, setMode] = useState<'local' | 'tcp'>('local');
    const [scope, setScope] = useState('127.0.0.1'), [note, setNote] = useState('');
    const [ports, setPorts] = useState('22,80,443,445,3389');
    const [approved, setApproved] = useState(false);
    const [error, setError] = useState(''), [connection, setConnection] = useState('');
    const [pending, setPending] = useState(false);
    const [extended, setExtended] = useState(false);

    async function check() {
        setConnection('正在连接…');
        try {
            const result = await localAgent().status();
            setConnection(`${result.name} · ${result.version} · ${result.modelConfigured ? result.model + ' 已配置' : '模型未配置，采集可独立使用'}`);
        } catch (err) { setConnection((err as Error).message); }
    }
    async function submit() {
        setError(''); setPending(true);
        try {
            let options: Options | undefined;
            if (source === 'agent') {
                const values = ports.split(/[,，\s]+/).filter(Boolean).map(Number);
                if (!values.length || values.length > 32 || values.some(value => !Number.isInteger(value) || value < 1 || value > 65535))
                    throw Error('请输入 1–32 个有效端口');
                if (mode === 'tcp' && !approved) throw Error('请先确认本次 TCP 检查的目标范围');
                options = { mode, ports: values, timeout: .5, analyze: true, approved, extended };
            }
            setError(await onStart(scope, note, options));
        } catch (err) { setError((err as Error).message); }
        finally { setPending(false); }
    }
    return <div className="setup-area">
        <div className="setup-intro"><span className="eyebrow"><Sparkles size={15}/> TRACEGRID WORKSPACE</span><h1>看清网络。<br/><span>让安全行动更从容。</span></h1><p>连接本机 Agent，采集资产与执行记录，<br/>根据真实证据梳理暴露面与风险。</p><div className="setup-capabilities"><span><Network size={16}/>实时拓扑</span><span><ShieldCheck size={16}/>证据分析</span><span><MessageSquare size={16}/>智能体协作</span></div></div>
        <form className="mission-setup" onSubmit={event => { event.preventDefault(); void submit(); }}>
            <div className="setup-icon"><Network size={26}/></div><span className="eyebrow">START A MISSION</span><h2>开启网络任务</h2>
            <fieldset className="setup-source"><legend>执行来源</legend><label><input type="radio" name="source" checked={source === 'agent'} onChange={() => { setSource('agent'); setScope('127.0.0.1'); }}/>本机 Agent</label><label><input type="radio" name="source" aria-label="本地演示" checked={source === 'demo'} onChange={() => { setSource('demo'); setScope('192.0.2.0/24'); }}/>本地演示</label></fieldset>
            {source === 'agent' ? <>
                <div className="setup-agent-connection"><button type="button" onClick={() => { void check(); }}><PlugZap size={14}/>检查连接</button><small role="status">{connection || '先启动同级 AgentPlatformAgent 项目的 Python 服务'}</small></div>
                <label>采集方式<select aria-label="采集方式" value={mode} onChange={event => { setMode(event.target.value as 'local' | 'tcp'); setApproved(false); }}><option value="local">本机资产与安全体检</option><option value="tcp">指定范围 TCP 检查</option></select></label>
            </> : <p>使用独立的合成资产与事件，不执行真实采集。</p>}
            <label>任务范围<input aria-label="任务范围" value={scope} onChange={event => { setScope(event.target.value); setApproved(false); }} placeholder="127.0.0.1 或私网 CIDR" required/></label>
            {source === 'agent' && mode === 'tcp' && <><label>检查端口<input aria-label="检查端口" value={ports} onChange={event => { setPorts(event.target.value); setApproved(false); }}/></label><label className="setup-check"><input type="checkbox" aria-label="确认检查范围" checked={approved} onChange={event => setApproved(event.target.checked)}/>确认仅检查上述已授权范围和端口（最多 256 地址）</label></>}
            {source === 'agent' && mode === 'local' && <label className="setup-check"><input type="checkbox" aria-label="扩展Linux体检" checked={extended} onChange={event => setExtended(event.target.checked)}/>扩展 Linux 体检（调用已安装的 Lynis，Windows 不执行）</label>}
            <details><summary>补充主机配置 <span>可选</span></summary><label>配置备注<textarea aria-label="主机配置备注" value={note} onChange={event => setNote(event.target.value)} placeholder="系统、管理方式等非敏感信息"/><small>请勿填写密码或密钥</small></label></details>
            {error && <p className="mission-error" role="alert">{error}</p>}{source === 'agent' && <p className="setup-agent-note"><Sparkles size={13}/>Agent 将结合采集结果与检查证据直接分析</p>}<button className="accent-button" type="submit" disabled={pending}>{pending ? '正在创建任务…' : '开始任务 →'}</button>
            {source === 'agent' && <><button className="setup-chat-button" type="button" disabled={pending} onClick={async () => {
                setPending(true); setError('');
                try { setError(await onStart('127.0.0.1', '', { mode: 'chat', ports: [443], timeout: .5, approved: false, analyze: true })); }
                catch (err) { setError((err as Error).message); }
                finally { setPending(false); }
            }}><MessageSquare size={14}/>直接与智能体对话</button><small>仅对话，不采集；内容发送至已配置的中转站。</small></>}
        </form>
    </div>;
}
