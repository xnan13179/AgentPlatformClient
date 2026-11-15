import { useEffect, useState } from 'react';
import { Sparkles, Network, PlugZap, ArrowUpRight } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { LocalAgentRequest, LocalAgentStatus } from '../../../../../../contracts/src/local-agent';
import NetworkTargets from './NetworkTargets';
import { primaryInterface, setupOptions } from './request.mjs';
type Options = Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>;
export default function MissionSetup({ onStart }: { onStart: (scope: string, note: string, options?: Options) => Promise<string> | string }) {
    const [mode, setMode] = useState<'local' | 'network' | 'chat'>('network');
    const [target, setTarget] = useState<'network' | 'ip'>('network');
    const [note, setNote] = useState(''), [error, setError] = useState('');
    const [connection, setConnection] = useState('正在连接…'), [connected, setConnected] = useState(false);
    const [checking, setChecking] = useState(false), [pending, setPending] = useState(false);
    const [status, setStatus] = useState<LocalAgentStatus>();
    const [agentIds, setAgentIds] = useState<string[]>([]);
    const agents = status?.agents || [];
    const selected = agents.filter(agent => agentIds.includes(agent.id));
    const network = selected[0]?.network || (!agents.length ? status?.network : undefined);
    const primary = primaryInterface(network);
    const scope = mode === 'network' ? (target === 'ip' ? primary?.ip : primary?.cidr) || '' : '127.0.0.1';
    useEffect(() => { void check(); const refresh = () => { void check(); }; window.addEventListener('tracegrid-settings-changed', refresh); return () => window.removeEventListener('tracegrid-settings-changed', refresh); }, []);
    async function check() {
        setChecking(true); setError('');
        try {
            const result = await localAgent().status();
            setStatus(result); setConnected(true);
            setAgentIds(current => {
                const remaining = current.filter(id => result.agents?.some(agent => agent.id === id));
                return remaining.length ? remaining : result.agents?.length ? [result.agents.find(agent => agent.online)?.id || result.agents[0].id] : [];
            });
            setConnection(result.modelConfigured ? '已连接 · 模型已配置' : '已连接 · 请在设置中配置模型');
        } catch (err) { setConnected(false); setConnection((err as Error).message); }
        finally { setChecking(false); }
    }
    async function submit() {
        setError(''); setPending(true);
        try {
            if (!connected) throw Error('请先检查连接');
            if (agents.length && !agentIds.length) throw Error('请选择采集 Agent');
            if (mode === 'network' && !scope) throw Error('Agent 尚未上报默认 IP 和网段，请刷新连接');
            setError(await onStart(scope, note, setupOptions(mode, agentIds, target) as Options));
        } catch (err) { setError((err as Error).message); }
        finally { setPending(false); }
    }
    return <div className="setup-area"><form className="mission-setup" onSubmit={event => { event.preventDefault(); void submit(); }}>
        <header className="setup-heading"><span className="setup-icon"><Network size={23}/></span><div><span className="eyebrow">TRACEGRID</span><h2>让智能体开始检查</h2></div></header>
        <div className="setup-agent-connection"><small role="status" className={connected ? 'connected' : ''}>{connection}</small><button type="button" disabled={checking || pending} onClick={() => { void check(); }}><PlugZap size={14}/>{checking ? '连接中…' : '检查连接'}</button></div>
        <fieldset className="setup-collection-agents"><legend>采集 Agent <small>可多选</small></legend><div>{agents.length ? agents.map(agent => <label className="setup-check" key={agent.id}><input type="checkbox" aria-label={'选择采集点 ' + agent.name} checked={agentIds.includes(agent.id)} disabled={pending} onChange={event => setAgentIds(current => event.target.checked ? [...current, agent.id] : current.filter(id => id !== agent.id))}/><strong>{agent.name}</strong><small className={agent.online ? 'online' : ''}>{agent.online ? '在线' : '离线'}</small></label>) : <p>连接后显示可用 Agent</p>}</div></fieldset>
        <label>采集方式<select aria-label="采集方式" value={mode} disabled={pending} onChange={event => setMode(event.target.value as typeof mode)}><option value="network">内网资源发现与服务体检</option><option value="local">Agent 主机体检</option><option value="chat">与智能体对话</option></select></label>
        <NetworkTargets network={network} scope={scope} local={mode !== 'network'} onSelect={value => setTarget(value === primary?.ip ? 'ip' : 'network')}/>
        {selected.length > 1 && mode === 'network' && <small className="setup-multi-summary">将分别检查 {selected.length} 个 Agent 的{target === 'network' ? '默认网段' : '默认 IP'}</small>}
        <label>检查需求<textarea aria-label="智能体检查需求" value={note} maxLength={1000} onChange={event => setNote(event.target.value)} placeholder={mode === 'local' ? '例如：检查防火墙、账号和系统配置风险' : mode === 'chat' ? '描述问题，或让智能体为你安排检查' : '例如：发现联网设备，检查 Web、SSH 和数据库服务风险'}/></label>
        {error && <p className="mission-error" role="alert">{error}</p>}
        <footer className="setup-actions"><small><Sparkles size={13}/>工具与步骤由智能体安排</small><button className="accent-button" type="submit" disabled={pending || checking || !connected}>{pending ? '正在创建…' : mode === 'chat' ? '开始对话' : '开始检查'}<ArrowUpRight size={16}/></button></footer>
    </form></div>;
}
