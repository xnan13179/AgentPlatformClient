import { useEffect, useRef } from 'react';
import { Activity, Network, FileText, MessageSquare, Pause, Play, PanelRightClose, Package, Route, Globe, Radio, Fingerprint, ShieldCheck, Server, Wrench, RotateCw } from 'lucide-react';
import type { useMission } from '../../state/useMission';
import { Chat } from '../chat';
import type { ChatMode } from '../chat';
import { Timeline } from '../timeline';
import { Analysis } from '../analysis';
import { HoneyDetails } from '../honey';
import { InvestigationDetails } from '../investigation';
import { honeyRecords } from '../../model/honey';
import DiscoveryEvidence, { ServiceList } from './DiscoveryEvidence';
import DiscoverySummary from './DiscoverySummary';
import ToolsPanel from './ToolsPanel';
export type InspectorTab = 'timeline' | 'tools' | 'node' | 'report' | 'chat' | 'honey' | 'trace';
const tabs = [
    { id: 'timeline', label: '执行', icon: Activity },
    { id: 'tools', label: '功能', icon: Wrench },
    { id: 'node', label: '节点', icon: Network },
    { id: 'report', label: '分析', icon: FileText },
    { id: 'honey', label: '蜜点', icon: Package },
    { id: 'trace', label: '溯源', icon: Route },
    { id: 'chat', label: '对话', icon: MessageSquare },
] as const;
const status = { draft: '待开始', running: '执行中', paused: '待确认', completed: '已完成' };
const agentStatus = { running: '采集中', paused: '已暂停', completed: '已完成', partial: '部分完成', cancelled: '已取消', failed: '执行失败' };
export default function Inspector({ mission: m, tab, onTab, chat, onChat, onEvidence, onAsk, onCollapse, onAnalysis, onHoney, onTrace }: {
    onCollapse: () => void;
    onAnalysis: () => void;
    onHoney: () => void;
    onTrace: (id?: string) => void;
    mission: ReturnType<typeof useMission>;
    tab: InspectorTab;
    onTab: (tab: InspectorTab) => void;
    chat: ChatMode;
    onChat: (mode: ChatMode) => void;
    onEvidence: (id: string) => void;
    onAsk: (text: string) => void;
}) {
    const operations = m.visibleOperations;
    const investigation = [...operations].reverse().find(op => op.investigation)?.investigation;
    const honey = honeyRecords(operations, m.graph.nodes);
    const remote = m.session.remote;
    const waiting = remote?.status === 'paused' && !!remote.interaction && !remote.interaction.answer;
    const progress = remote?.progress;
    const phaseLabel = waiting ? '等待回答' : remote?.status === 'paused' && remote.phase === 'analysis' ? 'AI 总结待重试' : remote?.status === 'running' ? remote.phase === 'analysis' ? 'AI 分析中' : remote.phase === 'planning' ? '智能体决策中' : remote.phase === 'queued' ? '等待采集点' : '采集中' : remote ? agentStatus[remote.status] : '';
    const scroll = useRef<HTMLDivElement>(null);
    useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [tab, m.session.id]);
    return <aside className="mission-inspector" aria-label="任务详情">
        <div className="mission-control"><div className="inspector-heading"><strong>任务详情</strong><span className="inspector-scope">{m.session.scope || '未开始'}</span></div><span className={'run-state ' + (remote?.status ?? m.session.status)}>{remote ? phaseLabel : status[m.session.status]}</span><div className="control-actions">{!waiting && ['running', 'paused'].includes(m.session.status) && <button aria-label={m.session.status === 'running' ? '暂停任务' : '继续任务'} onClick={m.toggle}>{m.session.status === 'running' ? <Pause size={14}/> : <Play size={14}/>}</button>}{remote && ['running', 'paused'].includes(remote.status) && <button aria-label="取消采集" title="取消采集并保留记录" onClick={m.stopAgent}>×</button>}<button aria-label="隐藏右侧栏" title="隐藏右侧栏" onClick={onCollapse}><PanelRightClose size={16}/></button></div></div>
        <div className="inspector-tabs" role="tablist" aria-label="详情内容">{tabs.map(({ id, label, icon: Icon }) => <button key={id} id={'tab-' + id} role="tab" aria-selected={tab === id} aria-controls={'panel-' + id} onClick={() => onTab(id)} onKeyDown={e => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key))
                    return;
                e.preventDefault();
                const index = tabs.findIndex(t => t.id === id);
                const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                onTab(tabs[next].id);
                document.getElementById('tab-' + tabs[next].id)?.focus();
            }} tabIndex={tab === id ? 0 : -1}><Icon size={16}/>{label}</button>)}</div>
        <div ref={scroll} className={'inspector-content tab-' + tab} role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab}>
            {m.session.status === 'draft' ? <div className="inspector-empty"><strong>等待任务开始</strong><p>执行后生成拓扑与操作记录</p></div> : <>
                {tab === 'timeline' && <>
                    {remote && <section className={'agent-run-progress ' + remote.status} aria-label="Agent采集进度">
                        <div className="agent-progress-head"><strong>Agent · {phaseLabel}</strong>{remote.agentState?.executionMode === 'manual' ? <span className="agent-autonomous-pill manual">自选功能</span> : remote.agentState?.autonomousMode && <span className="agent-autonomous-pill">自主决策</span>}</div>
                        <progress value={remote.processed} max={Math.max(1, remote.total)}/>
                        <small>{remote.processed} / {remote.total} 项操作 · 范围 {m.session.scope}</small>
                        {remote.phase === "collecting" && progress && progress.total > 0 && <small>{progress.label} · {progress.completed} / {progress.total} 批次</small>}
                        {remote.agentState?.currentGoal && remote.status === 'running' && <small className="agent-current-goal">当前子目标：{remote.agentState.currentGoal}</small>}
                        {!!remote.agentState?.taskPlan?.length && <details className="agent-inline-plan"><summary>{remote.agentState.executionMode === 'manual' ? '自选执行清单' : '智能体动态规划'}（{remote.agentState.taskPlan.length} 项）</summary><ol>{remote.agentState.taskPlan.map((goal, idx) => <li key={idx}>{goal}</li>)}</ol></details>}
                        {remote.phase === "analysis" && remote.status === "running" && <small>采集已结束，正在整理证据与生成分析。</small>}
                        {remote.error && <p role="alert">{remote.error}</p>}
                        <div className="agent-progress-actions">
                            {remote.status === 'failed' && remote.retryable && <button className="agent-retry" aria-label="重试失败步骤" onClick={m.toggle}><Play size={14}/>重试失败步骤</button>}
                            <button type="button" className="agent-open-tools" onClick={() => onTab('tools')}><RotateCw size={13}/>选择功能重跑</button>
                        </div>
                    </section>}
                    {remote?.phase === 'queued' && remote.waitingReason && <p className="agent-waiting-reason" role="status">{remote.waitingReason}</p>}
                    <DiscoverySummary report={remote?.discoveryReport}/>
                    <Timeline key={m.session.id} session={m.session} cursor={m.cursor} historical={m.history !== null} onInspect={m.inspect} onLatest={m.latest} onAsk={op => onAsk(`请解释执行时序第 ${op.index + 1} 步“${op.title}”的实际探测结果、证据和检查局限。`)}/>
                </>}
                {tab === 'tools' && <ToolsPanel session={m.session} node={m.node} onRun={async (toolIds, options) => {
                    const err = await m.rerunTools(toolIds, options);
                    if (!err) onTab('timeline');
                    return err;
                }}/>}
                {tab === 'node' && <section className="node-details"><div className="panel-title"><h2>节点信息</h2><span>{m.node ? '已选中' : '未选择'}</span></div>{m.node ? <><h3>{m.node.name}<span>{m.node.type}</span></h3><dl><dt><Globe size={13}/>地址</dt><dd className="node-address">{m.node.ip}</dd><dt><Radio size={13}/>来源</dt><dd>{m.node.source}</dd>{m.node.mac && <><dt><Fingerprint size={13}/>MAC</dt><dd>{m.node.mac}{m.node.neighborState ? ` · ${m.node.neighborState}` : ""}</dd></>}<dt><ShieldCheck size={13}/>状态</dt><dd>{m.node.honey ? '蜜点已标记' : m.node.observationState === 'candidate' ? '未证实在线' : m.node.risk ? '待复核' : '已发现'}</dd><dt><Server size={13}/>服务</dt><dd><ServiceList services={m.node.services}/></dd></dl><DiscoveryEvidence node={m.node}/>{m.node.honey && <button className="node-honey-button" onClick={onHoney}><Package size={14}/>查看蜜点部署信息</button>}<button className="evidence-button" onClick={() => m.node?.discoveredBy && onEvidence(m.node.discoveredBy)}>查看资产发现过程 ↗</button></> : <div className="inspector-empty"><Network size={30}/><p>选择拓扑节点查看信息</p></div>}</section>}
                {tab === 'honey' && <HoneyDetails records={honey} investigation={investigation} compact onExpand={onHoney}/>}
                {tab === 'trace' && <InvestigationDetails value={investigation} compact onExpand={onTrace}/>}
                {tab === 'report' && <Analysis operations={operations} onExpand={onAnalysis}/>}
                {tab === 'chat' && (chat === 'right' ? <Chat session={m.session} mode={chat} onMode={onChat} onSend={onAsk} onInput={m.answerInput} busy={m.agentThinking} onHealth={() => { void m.startHealth(); }}/> : <div className="inspector-empty"><MessageSquare size={30}/><p>{chat === 'hidden' ? '对话已隐藏' : chat === 'floating' ? '对话在浮动窗口中' : '对话已展开'}</p><button onClick={() => onChat('right')}>在此打开对话</button></div>)}
            </>}
        </div>
    </aside>;
}
