import { useEffect, useState } from 'react';
import { Sparkles, Network, ShieldCheck, MessageSquare, PlugZap } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { LocalAgentRequest, LocalAgentStatus } from '../../../../../../contracts/src/local-agent';
import NetworkTargets from './NetworkTargets';
import DiscoveryOptions, { DISCOVERY_TCP_PORTS } from './DiscoveryOptions';

type Options = Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>;
export default function MissionSetup({ onStart }: {
    onStart: (scope: string, note: string, options?: Options) => Promise<string> | string;
}) {
    const [mode, setMode] = useState<'local' | 'tcp' | 'network'>('network');
    const [scope, setScope] = useState(''), [note, setNote] = useState('');
    const [ports, setPorts] = useState(DISCOVERY_TCP_PORTS);
    const [udp, setUdp] = useState(true);
    const [reverseDns, setReverseDns] = useState(true);
    const [approved, setApproved] = useState(false);
    const [error, setError] = useState(''), [connection, setConnection] = useState('');
    const [pending, setPending] = useState(false), [extended, setExtended] = useState(false);
    const [tools, setTools] = useState<LocalAgentStatus['networkTools']>();
    const [network, setNetwork] = useState<LocalAgentStatus['network']>();
    useEffect(() => { void check(); }, []);

    async function check() {
        setConnection('正在连接…');
        try {
            const result = await localAgent().status();
            setTools(result.networkTools); setNetwork(result.network);
            const primary = result.network?.interfaces[0];
            if (primary) setScope(current => current || primary.cidr);
            setConnection(`${result.name} · ${result.version} · ${result.modelConfigured ? result.model + ' 已配置' : '模型未配置，采集可独立使用'}`);
        } catch (err) { setConnection((err as Error).message); }
    }
    function selectScope(value: string) { setScope(value); setApproved(false); }
    async function submit() {
        setError(''); setPending(true);
        try {
            const values = ports.split(/[,，\s]+/).filter(Boolean).map(Number);
            if (!values.length || values.length > 32 || values.some(value => !Number.isInteger(value) || value < 1 || value > 65535))
                throw Error('请输入 1–32 个有效端口');
            if (mode !== 'local' && !approved) throw Error('请先确认本次网络检查的目标范围');
            setError(await onStart(scope, note, { mode, ports: values, udpPorts: mode === 'network' && udp ? [137,1900,3702,5353] : [], reverseDns: mode === 'network' && reverseDns, timeout: .8, analyze: true, approved, extended }));
        } catch (err) { setError((err as Error).message); }
        finally { setPending(false); }
    }
    return <div className="setup-area">
        <div className="setup-intro"><span className="eyebrow"><Sparkles size={15}/> TRACEGRID WORKSPACE</span><h1>看清网络。<br/><span>让安全行动更从容。</span></h1><p>连接 Agent，发现内网资源与服务，<br/>根据真实证据梳理暴露面与风险。</p><div className="setup-capabilities"><span><Network size={16}/>实时拓扑</span><span><ShieldCheck size={16}/>证据分析</span><span><MessageSquare size={16}/>智能体协作</span></div></div>
        <form className="mission-setup" onSubmit={event => { event.preventDefault(); void submit(); }}>
            <div className="setup-icon"><Network size={26}/></div><span className="eyebrow">START A MISSION</span><h2>开启真实网络检查</h2>
            <div className="setup-agent-connection"><button type="button" onClick={() => { void check(); }}><PlugZap size={14}/>检查连接</button><small role="status">{connection || '先启动同级 AgentPlatformAgent 项目的 Python 服务'}</small></div>
            {tools && <details className="setup-tool-status"><summary>工具能力 · {tools.filter(tool => tool.available).length}/{tools.length} 可用</summary><ul>{tools.map(tool => <li key={tool.id}><strong>{tool.name}</strong> · {tool.available ? '就绪' : tool.reason || '未构建'}</li>)}</ul></details>}
            <label>采集方式<select aria-label="采集方式" value={mode} onChange={event => {
                const next=event.target.value as typeof mode; setMode(next); setApproved(false);
                setScope(next === 'local' ? '127.0.0.1' : network?.interfaces[0]?.cidr || '');
            }}><option value="network">内网资源发现与服务体检</option><option value="local">仅 Agent 本机配置体检</option><option value="tcp">仅 TCP 端口观测（最多 256 地址）</option></select></label>
            {mode !== 'local' && <NetworkTargets network={network} scope={scope} onSelect={selectScope}/>}
            <label>任务范围<input aria-label="任务范围" value={scope} onChange={event => selectScope(event.target.value)} placeholder="内网 CIDR 扫描网段；单个 IP 只检查该主机" required/></label>
            {mode !== 'local' && <><label>TCP 检查端口<input aria-label="检查端口" value={ports} onChange={event => { setPorts(event.target.value); setApproved(false); }}/></label>{mode === 'network' && <DiscoveryOptions udp={udp} reverseDns={reverseDns} onDns={value => { setReverseDns(value); setApproved(false); }} onUdp={value => { setUdp(value); setApproved(false); }} onPreset={value => { setPorts(value); setApproved(false); }}/>}<label className="setup-check"><input type="checkbox" aria-label="确认检查范围" checked={approved} onChange={event => setApproved(event.target.checked)}/>确认检查上述范围和 TCP{mode === 'network' && udp ? '/UDP' : ''} 端口；大网段将分批执行</label></>}
            {mode === 'network' && <label>检查需求<textarea aria-label="智能体检查需求" value={note} onChange={event => setNote(event.target.value)} placeholder="例如：发现内网主机与设备，识别 Web、SSH 和数据库服务，检查配置与暴露面"/><small>多路工具独立发现后合并资源；只根据实际证据登记。</small></label>}
            {mode === 'local' && <label className="setup-check"><input type="checkbox" aria-label="扩展Linux体检" checked={extended} onChange={event => setExtended(event.target.checked)}/>扩展 Linux 体检（调用项目内 Lynis，Windows 不执行）</label>}
            {mode !== 'network' && <details><summary>补充说明 <span>可选</span></summary><label>检查需求<textarea aria-label="主机配置备注" value={note} onChange={event => setNote(event.target.value)} placeholder="系统、管理方式等非敏感信息"/></label></details>}
            {error && <p className="mission-error" role="alert">{error}</p>}<p className="setup-agent-note"><Sparkles size={13}/>Agent 将结合采集结果与检查证据直接分析</p><button className="accent-button" type="submit" disabled={pending}>{pending ? '正在创建任务…' : mode === 'local' ? '检查 Agent 本机 →' : '开始检查所选范围 →'}</button>
            <button className="setup-chat-button" type="button" disabled={pending} onClick={async () => {
                setPending(true); setError('');
                try { setError(await onStart('127.0.0.1', '', { mode: 'chat', ports: [443], timeout: .5, approved: false, analyze: true })); }
                catch (err) { setError((err as Error).message); }
                finally { setPending(false); }
            }}><MessageSquare size={14}/>直接与智能体对话</button><small>仅对话，不采集；内容发送至已配置的中转站。</small>
        </form>
    </div>;
}
