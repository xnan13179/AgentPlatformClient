import { useEffect, useMemo, useState } from 'react';
import {
    Sparkles, Network, PlugZap, ArrowUpRight, Cpu, SlidersHorizontal,
    Globe, MonitorCheck, MessageSquare, Search, CheckSquare,
} from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { LocalAgentRequest, LocalAgentStatus } from '../../../../../../contracts/src/local-agent';
import NetworkTargets from './NetworkTargets';
import { primaryInterface, setupOptions } from './request.mjs';
import { groupTools, QUICK_BUNDLES, TOOL_DESCRIPTIONS } from '../shared/toolCatalog';

type Options = Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>;
type Mode = 'network' | 'external' | 'local' | 'chat';

const MODES: readonly { id: Mode; label: string; icon: typeof Network }[] = [
    { id: 'network', label: '内网体检', icon: Network },
    { id: 'external', label: '外网域名', icon: Globe },
    { id: 'local', label: '主机体检', icon: MonitorCheck },
    { id: 'chat', label: 'AI 对话', icon: MessageSquare },
];

const PRESETS = {
    network: [
        { label: '全面自主深度体检', text: '全面发现目标资产与开放端口，深度识别服务与 Web/中间件指纹，自主深入核查应用暴露、前端 JS 敏感与 SourceMap 线索、Web 安全姿态与 16 协议认证配置。' },
        { label: 'Web 与目录/JS 专项', text: '重点识别 Web 服务与框架指纹，核查管理控制台暴露、敏感目录、前端 JS 敏感线索与 Web 输出编码/错误回显姿态。' },
        { label: '数据库与管理口审计', text: '重点核查 Redis/MongoDB/MySQL/PostgreSQL/MSSQL/Oracle/FTP/SSH/SMB/RDP/ZooKeeper/VNC/SNMP 等协议的访问控制与认证姿态。' },
    ],
    external: [
        { label: '域名资产 + 全面体检', text: '通过被动子域名与 DNS/CDN 情报整理域名线索，并对批准目标执行深度指纹、应用暴露、敏感目录、JS 与 TLS/Web 姿态审计。' },
        { label: 'Web 暴露与 JS 审计', text: '深度识别 Web 组件指纹，重点检查管理控制台暴露、敏感目录、前端 JS 敏感特征与 Web 安全姿态。' },
    ],
    local: [
        { label: '主机安全基线体检', text: '全面检查采集主机的防火墙、远程访问、账号权限与系统安全基线。' },
    ],
    chat: [
        { label: '规划检查方案', text: '查看当前在线采集点与可用能力，帮我规划本轮安全检查。' },
    ],
} as const;

export default function MissionSetup({ onStart }: { onStart: (scope: string, note: string, options?: Options) => Promise<string> | string }) {
    const [mode, setMode] = useState<Mode>('network');
    const [execMode, setExecMode] = useState<'autonomous' | 'manual'>('autonomous');
    const [selectedTools, setSelectedTools] = useState<string[]>([]);
    const [categoryFilter, setCategoryFilter] = useState<string>('全部');
    const [query, setQuery] = useState('');
    const [externalTarget, setExternalTarget] = useState('');
    const [target, setTarget] = useState<'network' | 'ip'>('network');
    const [note, setNote] = useState(''), [error, setError] = useState('');
    const [credentialAudit, setCredentialAudit] = useState(false);
    const [connection, setConnection] = useState('连接中…'), [connected, setConnected] = useState(false);
    const [checking, setChecking] = useState(false), [pending, setPending] = useState(false);
    const [status, setStatus] = useState<LocalAgentStatus>();
    const [agentIds, setAgentIds] = useState<string[]>([]);

    const agents = status?.agents || [];
    const selected = agents.filter(agent => agentIds.includes(agent.id));
    const network = selected[0]?.network || (!agents.length ? status?.network : undefined);
    const isLocal = mode === 'local';
    const isExternal = mode === 'external';

    const activeTools = useMemo(() => {
        if (mode === 'chat') return selected[0]?.networkTools || status?.networkTools || [];
        return isLocal
            ? (selected[0]?.hostTools || status?.hostTools || [])
            : (selected[0]?.networkTools || status?.networkTools || []);
    }, [mode, isLocal, selected, status]);

    const toolGroups = useMemo(() => groupTools(activeTools, isExternal, isLocal), [activeTools, isExternal, isLocal]);
    const categories = useMemo(() => ['全部', ...toolGroups.map(([name]) => name)], [toolGroups]);
    const readyToolIds = useMemo(() => new Set(toolGroups.flatMap(([, items]) => items.filter(i => i.available).map(i => i.id))), [toolGroups]);
    const totalReady = readyToolIds.size;

    const filteredGroups = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return toolGroups
            .filter(([name]) => categoryFilter === '全部' || name === categoryFilter)
            .map(([name, items]) => [
                name,
                needle
                    ? items.filter(tool => `${tool.name} ${tool.id} ${TOOL_DESCRIPTIONS[tool.id] || tool.purpose || ''}`.toLowerCase().includes(needle))
                    : items,
            ] as const)
            .filter(([, items]) => items.length > 0);
    }, [toolGroups, categoryFilter, query]);

    const primary = primaryInterface(network);
    const scope = mode === 'external' ? externalTarget.trim() : mode === 'network' ? (target === 'ip' ? primary?.ip : primary?.cidr) || '' : '127.0.0.1';

    useEffect(() => { setSelectedTools([]); setCategoryFilter('全部'); }, [mode]);

    useEffect(() => {
        void check();
        const refresh = () => { void check(); };
        window.addEventListener('tracegrid-settings-changed', refresh);
        return () => window.removeEventListener('tracegrid-settings-changed', refresh);
    }, []);

    async function check() {
        setChecking(true); setError('');
        try {
            const result = await localAgent().status();
            setStatus(result); setConnected(true);
            setAgentIds(current => {
                const remaining = current.filter(id => result.agents?.some(agent => agent.id === id));
                return remaining.length ? remaining : result.agents?.length ? [result.agents.find(agent => agent.online)?.id || result.agents[0].id] : [];
            });
            setConnection(result.modelConfigured ? '已连接 · 模型就绪' : '已连接 · 仅自选模式');
        } catch (err) { setConnected(false); setConnection((err as Error).message); }
        finally { setChecking(false); }
    }

    function toggleTool(id: string) {
        if (mode !== 'chat' && execMode !== 'manual') setExecMode('manual');
        setSelectedTools(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    function applyBundle(ids: readonly string[]) {
        if (mode === 'chat') setMode('network');
        setExecMode('manual');
        setSelectedTools(ids.filter(id => readyToolIds.has(id)));
    }

    async function submit() {
        setError(''); setPending(true);
        try {
            if (!connected) throw Error('请先检查连接');
            if (agents.length && !agentIds.length) throw Error('请选择采集 Agent');
            if (mode === 'network' && !scope) throw Error('Agent 尚未上报默认网段，请刷新连接');
            if (mode === 'external' && !scope) throw Error('请输入目标域名或 IP');
            if (mode !== 'chat' && execMode === 'manual' && !selectedTools.length) throw Error('请在右侧至少勾选 1 项功能');
            const chosen = mode !== 'chat' && execMode === 'manual' ? selectedTools : undefined;
            const effectiveNote = note.trim() || (chosen ? `自选执行 ${chosen.length} 项检查` : '');
            const options = setupOptions(mode, agentIds, target, chosen) as Options;
            if (mode === 'network' && credentialAudit) options.credentialAudit = true;
            setError(await onStart(scope, effectiveNote, options));
        } catch (err) { setError((err as Error).message); }
        finally { setPending(false); }
    }

    return <div className="setup-area">
        <div className="setup-launchpad">
            <div className="launchpad-grid">
                <form className="mission-setup launchpad-card" onSubmit={event => { event.preventDefault(); void submit(); }}>
                    <div className="setup-card-head">
                        <h2>新建评估任务</h2>
                        <div className="setup-conn-inline">
                            <span className={'conn-dot' + (connected ? ' is-online' : '')}/>
                            <small role="status" className={connected ? 'connected' : ''}>{connection}</small>
                            <button type="button" className="icon-refresh-btn" title="刷新连接" disabled={checking || pending} onClick={() => { void check(); }}>
                                <PlugZap size={13}/>
                            </button>
                        </div>
                    </div>

                    <div className="setup-mode-tabs" role="radiogroup" aria-label="采集方式">
                        {MODES.map(item => {
                            const Icon = item.icon;
                            return <button
                                key={item.id}
                                type="button"
                                role="radio"
                                aria-checked={mode === item.id}
                                disabled={pending}
                                className={mode === item.id ? 'active' : ''}
                                onClick={() => setMode(item.id)}
                            >
                                <Icon size={14}/><span>{item.label}</span>
                            </button>;
                        })}
                    </div>

                    <fieldset className="setup-collection-agents">
                        <legend>采集 Agent</legend>
                        <div>
                            {agents.length ? agents.map(agent => {
                                const iface = primaryInterface(agent.network);
                                return <label className="setup-check" key={agent.id}>
                                    <input
                                        type="checkbox"
                                        aria-label={'选择采集点 ' + agent.name}
                                        checked={agentIds.includes(agent.id)}
                                        disabled={pending}
                                        onChange={event => setAgentIds(current => event.target.checked ? [...current, agent.id] : current.filter(id => id !== agent.id))}
                                    />
                                    <strong>{agent.name}</strong>
                                    {iface?.cidr && <code>{iface.cidr}</code>}
                                    <small className={agent.online ? 'online' : ''}>{agent.online ? '在线' : '离线'}</small>
                                </label>;
                            }) : <p>连接后显示可用 Agent</p>}
                        </div>
                    </fieldset>

                    {mode === 'external'
                        ? <label className="field-label">目标网址 / 域名 / IP
                            <input type="text" aria-label="外网检查目标" value={externalTarget} maxLength={2048} disabled={pending} onChange={event => setExternalTarget(event.target.value)} placeholder="https://example.com、域名或 IPv4"/>
                        </label>
                        : <NetworkTargets network={network} scope={scope} local={mode !== 'network'} onSelect={value => setTarget(value === primary?.ip ? 'ip' : 'network')}/>}

                    {mode !== 'chat' && <div className="setup-exec-mode" role="group" aria-label="执行控制模式">
                        <button type="button" aria-pressed={execMode === 'autonomous'} disabled={pending} onClick={() => setExecMode('autonomous')}>
                            <Cpu size={14}/><strong>AI 自主决策</strong>
                        </button>
                        <button type="button" aria-pressed={execMode === 'manual'} disabled={pending} onClick={() => setExecMode('manual')}>
                            <SlidersHorizontal size={14}/><strong>自选功能执行</strong>
                        </button>
                    </div>}

                    {mode === 'network' && <label className="setup-check setup-auth-check" title="默认关闭。勾选后智能体可对已观测到的 FTP/Redis/HTTP Basic 服务尝试不超过 8 组内置默认口令，每组一次、限速执行，命中即停；密码不保存。">
                        <input
                            type="checkbox"
                            aria-label="授权默认口令验证"
                            checked={credentialAudit}
                            disabled={pending}
                            onChange={event => setCredentialAudit(event.target.checked)}
                        />
                        <strong>已获授权：允许默认口令验证</strong>
                        <small>仅 FTP/Redis/HTTP Basic · ≤8 组内置弱口令 · 命中即停 · 不保存密码</small>
                    </label>}

                    <label className="field-label">
                        {execMode === 'manual' && mode !== 'chat' ? '备注（可选）' : '检查需求'}
                        <textarea
                            aria-label="智能体检查需求"
                            value={note}
                            maxLength={1000}
                            onChange={event => setNote(event.target.value)}
                            placeholder={mode === 'local' ? '例如：检查防火墙、账号和系统基线' : mode === 'chat' ? '输入问题或要求智能体安排检查' : '描述需要重点检查的服务、Web 暴露或认证风险'}
                        />
                    </label>
                    {execMode === 'autonomous' && <div className="setup-presets" aria-label="快捷模板">
                        {PRESETS[mode].map(preset => <button key={preset.label} type="button" disabled={pending} onClick={() => setNote(preset.text)}>
                            <Sparkles size={11}/>{preset.label}
                        </button>)}
                    </div>}

                    {error && <p className="mission-error" role="alert">{error}</p>}
                    <footer className="setup-actions">
                        <button className="accent-button full" type="submit" disabled={pending || checking || !connected}>
                            {pending ? '正在创建…' : mode === 'chat' ? '开始对话' : execMode === 'manual' ? `执行所选功能${selectedTools.length ? ` (${selectedTools.length})` : ''}` : '启动智能体'}
                            <ArrowUpRight size={15}/>
                        </button>
                    </footer>
                </form>

                <section className="launchpad-card matrix-card" aria-label="可用能力目录">
                    <div className="matrix-head">
                        <div className="matrix-title">
                            <h3>可用能力</h3>
                            <span className="picker-count">
                                {execMode === 'manual' && mode !== 'chat' ? <>已选 <strong>{selectedTools.length}</strong> / {totalReady}</> : <>{totalReady} 项就绪</>}
                            </span>
                        </div>
                        <div className="matrix-search">
                            <Search size={13}/>
                            <input type="search" aria-label="搜索能力" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索功能…"/>
                        </div>
                    </div>

                    {mode !== 'chat' && toolGroups.length > 0 && <div className="picker-toolbar">
                        <div className="picker-bundles">
                            {!isLocal && QUICK_BUNDLES[isExternal ? 'external' : 'network'].map(bundle => (
                                <button key={bundle.label} type="button" disabled={pending} onClick={() => applyBundle(bundle.tools)}>
                                    <CheckSquare size={11}/>{bundle.label}
                                </button>
                            ))}
                            {isLocal && <button type="button" disabled={pending} onClick={() => { setExecMode('manual'); setSelectedTools([...readyToolIds]); }}>
                                <CheckSquare size={11}/>全选基线
                            </button>}
                            {selectedTools.length > 0 && <button type="button" disabled={pending} onClick={() => setSelectedTools([])}>清空</button>}
                        </div>
                    </div>}

                    {categories.length > 2 && <div className="matrix-tabs" role="tablist" aria-label="模块筛选">
                        {categories.map(cat => (
                            <button key={cat} type="button" role="tab" aria-selected={categoryFilter === cat} onClick={() => setCategoryFilter(cat)}>{cat}</button>
                        ))}
                    </div>}

                    <div className="picker-groups matrix-groups">
                        {filteredGroups.length === 0 ? <p className="matrix-empty">{connected ? '无匹配功能' : '连接后加载能力列表'}</p> : filteredGroups.map(([groupName, items]) => (
                            <div key={groupName} className="picker-group">
                                <div className="picker-group-head"><strong>{groupName}</strong><span>{items.filter(i => i.available).length}/{items.length}</span></div>
                                <div className="picker-grid">
                                    {items.map(tool => {
                                        const checked = selectedTools.includes(tool.id);
                                        const desc = TOOL_DESCRIPTIONS[tool.id] || tool.purpose || tool.reason || '';
                                        const selectable = tool.available && mode !== 'chat';
                                        return <label key={tool.id} className={'picker-item' + (!tool.available ? ' disabled' : '') + (checked ? ' checked' : '')} title={desc}>
                                            <input type="checkbox" disabled={!selectable || pending} checked={checked} onChange={() => toggleTool(tool.id)}/>
                                            <div>
                                                <div className="picker-item-title">
                                                    <strong>{tool.name}</strong>
                                                    {!tool.available && <em>未就绪</em>}
                                                </div>
                                                <small>{desc}</small>
                                            </div>
                                        </label>;
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    </div>;
}
