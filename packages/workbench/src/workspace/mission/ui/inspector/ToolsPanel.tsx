import { useEffect, useMemo, useState } from 'react';
import { Play, RotateCw, CheckCircle2, Clock, AlertCircle, Crosshair, Globe, Wrench, Search } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { AgentToolInfo } from '../../../../../../contracts/src/local-agent';
import type { MissionNode, Session } from '../../model/types';
import { groupTools, TOOL_DESCRIPTIONS } from '../shared/toolCatalog';

export default function ToolsPanel({ session, node, onRun }: {
    session: Session;
    node?: MissionNode;
    onRun: (tools: string[], options?: { targetIp?: string; targetPorts?: number[]; note?: string }) => Promise<string>;
}) {
    const remote = session.remote;
    const isLocal = remote?.mode === 'local';
    const isExternal = Boolean(remote?.external);
    const [tools, setTools] = useState<AgentToolInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<string[]>([]);
    const [targetMode, setTargetMode] = useState<'scope' | 'node'>('scope');
    const [filter, setFilter] = useState<string>('全部');
    const [query, setQuery] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const hasNodeTarget = Boolean(!isLocal && node && node.ip && node.ip !== 'Agent' && node.id !== 'agent-observer');
    const nodePorts = useMemo(() => {
        if (!node) return [];
        if (node.openPorts?.length) return node.openPorts;
        const parsed = node.services.map(s => /^TCP\/(\d+)/.exec(s)?.[1]).filter(Boolean).map(Number);
        return [...new Set(parsed)].sort((a, b) => a - b);
    }, [node]);
    useEffect(() => {
        if (!hasNodeTarget && targetMode === 'node') setTargetMode('scope');
    }, [hasNodeTarget, targetMode]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        void localAgent().status().then(status => {
            if (!active) return;
            const agent = status.agents?.find(a => a.id === remote?.agentId) || status.agents?.find(a => a.online) || status.agents?.[0];
            const list = isLocal ? (agent?.hostTools || status.hostTools || []) : (agent?.networkTools || status.networkTools || []);
            setTools(list);
            setLoading(false);
        }).catch(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [remote?.agentId, isLocal]);

    const executedMap = useMemo(() => {
        const map = new Map<string, { count: number; status: string }>();
        for (const item of remote?.executedTools || []) {
            const prev = map.get(item.tool);
            map.set(item.tool, { count: (prev?.count || 0) + 1, status: item.status });
        }
        return map;
    }, [remote?.executedTools]);

    const allGroups = useMemo(() => groupTools(tools, isExternal, isLocal), [tools, isExternal, isLocal]);
    const readyCount = useMemo(() => allGroups.reduce((n, [, items]) => n + items.filter(i => i.available).length, 0), [allGroups]);
    const filterTabs = useMemo(() => ['全部', '已执行', ...allGroups.map(([name]) => name)], [allGroups]);

    const groups = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return allGroups
            .filter(([name]) => filter === '全部' || filter === '已执行' || name === filter)
            .map(([name, items]) => [
                name,
                items.filter(tool => {
                    if (filter === '已执行' && !executedMap.has(tool.id)) return false;
                    if (!needle) return true;
                    const desc = tool.purpose || TOOL_DESCRIPTIONS[tool.id] || tool.reason || '';
                    return tool.name.toLowerCase().includes(needle)
                        || tool.id.toLowerCase().includes(needle)
                        || desc.toLowerCase().includes(needle);
                }),
            ] as const)
            .filter(([, items]) => items.length > 0);
    }, [allGroups, filter, query, executedMap]);

    function toggleTool(id: string) {
        setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    async function execute(toolIds: string[], singleLabel?: string) {
        if (!toolIds.length || busy) return;
        setError('');
        setBusy(true);
        try {
            const useNode = targetMode === 'node' && hasNodeTarget && node;
            const targetPorts = useNode && nodePorts.length ? nodePorts : undefined;
            const note = singleLabel
                ? `用户手动重新执行：${singleLabel}${useNode ? `（目标 ${node.ip}）` : ''}`
                : `用户自选执行 ${toolIds.length} 项功能${useNode ? `（目标 ${node.ip}）` : ''}`;
            const err = await onRun(toolIds, {
                ...(useNode ? { targetIp: node.ip, targetPorts } : {}),
                note,
            });
            if (err) setError(err);
            else setSelected([]);
        } finally {
            setBusy(false);
        }
    }

    if (!remote) {
        return <div className="inspector-empty"><Wrench size={28}/><strong>未关联在线采集任务</strong><p>新建真实任务后可在此查看并单独执行任意功能。</p></div>;
    }

    return <section className="tools-panel" aria-label="功能与重跑控制台">
        <div className="tools-panel-header">
            <div>
                <h2>功能目录与重跑</h2>
                <small>已执行 {executedMap.size} 项 · 采集端共 {readyCount} 项就绪 · 支持单点重跑或勾选组合执行</small>
            </div>
        </div>
        {!isLocal && <div className="tools-target-switch" role="group" aria-label="执行目标范围">
            <button type="button" aria-pressed={targetMode === 'scope'} onClick={() => setTargetMode('scope')}>
                <Globe size={13}/><span>当前任务范围<small>{session.scope}</small></span>
            </button>
            <button type="button" disabled={!hasNodeTarget} aria-pressed={targetMode === 'node'} onClick={() => setTargetMode('node')}>
                <Crosshair size={13}/><span>{hasNodeTarget && node ? `选中资产 ${node.ip}` : '选中节点（在拓扑中点选）'}{hasNodeTarget && nodePorts.length > 0 ? <small>{nodePorts.length} 个已发现端口</small> : null}</span>
            </button>
        </div>}
        <div className="tools-filter-bar">
            <div className="tools-search">
                <Search size={13}/>
                <input type="search" aria-label="搜索可重跑功能" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索功能或检测说明…"/>
            </div>
            <div className="tools-filter-pills" role="tablist" aria-label="按分类筛选功能">
                {filterTabs.map(tabName => (
                    <button key={tabName} type="button" role="tab" aria-selected={filter === tabName} onClick={() => setFilter(tabName)}>
                        {tabName}{tabName === '已执行' && executedMap.size > 0 ? ` (${executedMap.size})` : ''}
                    </button>
                ))}
            </div>
        </div>
        {error && <p className="mission-error" role="alert">{error}</p>}
        {loading ? <p className="tools-loading">正在读取采集端可用功能…</p> : groups.length === 0 ? <p className="tools-loading">{allGroups.length ? '当前筛选条件下无匹配功能。' : '暂未读取到可用功能清单，请确认控制中心与 Agent 在线。'}</p> : <div className="tools-groups">
            {groups.map(([groupName, items]) => <div key={groupName} className="tools-group">
                <div className="tools-group-title"><strong>{groupName}</strong><span>{items.filter(i => i.available).length}/{items.length} 就绪</span></div>
                <div className="tools-card-list">
                    {items.map(tool => {
                        const hist = executedMap.get(tool.id);
                        const checked = selected.includes(tool.id);
                        const desc = tool.purpose || TOOL_DESCRIPTIONS[tool.id] || tool.reason || '原子安全检查能力';
                        return <div key={tool.id} className={'tool-card' + (!tool.available ? ' is-disabled' : '') + (checked ? ' is-selected' : '')}>
                            <label className="tool-card-check">
                                <input type="checkbox" disabled={!tool.available || busy} checked={checked} onChange={() => toggleTool(tool.id)}/>
                                <div>
                                    <div className="tool-card-head">
                                        <strong>{tool.name}</strong>
                                        {hist ? <span className={'tool-run-badge ' + hist.status}>
                                            {hist.status === 'completed' ? <CheckCircle2 size={11}/> : hist.status === 'skipped' ? <AlertCircle size={11}/> : <Clock size={11}/>}
                                            {hist.status === 'completed' ? '已执行' : hist.status === 'partial' ? '部分完成' : hist.status === 'skipped' ? '已跳过' : '进行中'}
                                            {hist.count > 1 ? ` ×${hist.count}` : ''}
                                        </span> : !tool.available ? <span className="tool-run-badge unavailable">不可用</span> : <span className="tool-run-badge idle">未执行</span>}
                                    </div>
                                    <p>{tool.available ? desc : (tool.reason || '当前采集端未安装或平台不支持')}</p>
                                </div>
                            </label>
                            {tool.available && <button type="button" className="tool-quick-run" disabled={busy} title={hist ? '重新执行此功能' : '立即执行此功能'} onClick={() => { void execute([tool.id], tool.name); }}>
                                {hist ? <RotateCw size={12}/> : <Play size={12}/>}{hist ? '重跑' : '运行'}
                            </button>}
                        </div>;
                    })}
                </div>
            </div>)}
        </div>}
        {selected.length > 0 && <div className="tools-batch-bar">
            <span>已选 <strong>{selected.length}</strong> 项功能</span>
            <div>
                <button type="button" disabled={busy} onClick={() => setSelected([])}>清空</button>
                <button type="button" className="accent-button" disabled={busy} onClick={() => { void execute(selected); }}>
                    <Play size={13}/>{busy ? '正在派发…' : '执行所选功能'}
                </button>
            </div>
        </div>}
    </section>;
}
