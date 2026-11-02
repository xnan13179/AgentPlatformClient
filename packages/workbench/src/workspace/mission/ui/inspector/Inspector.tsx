import { useEffect, useRef } from 'react';
import { Activity, Network, FileText, MessageSquare, Pause, Play, PanelRightClose, Globe, Server, ShieldCheck, Database, Package, Route } from 'lucide-react';
import type { useMission } from '../../state/useMission';
import { Chat } from '../chat';
import type { ChatMode } from '../chat';
import { Timeline } from '../timeline';
import { StageGate } from '../timeline';
import { Analysis } from '../analysis';
import { HoneyDetails } from '../honey';
import { InvestigationDetails } from '../investigation';
import { honeyRecords } from '../../model/honey';
export type InspectorTab = 'timeline' | 'node' | 'report' | 'chat' | 'honey' | 'trace';
const tabs = [
    { id: 'timeline', label: '执行', icon: Activity },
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
    const operations = m.session.operations.slice(0, m.cursor + 1);
    const investigation = [...operations].reverse().find(op => op.investigation)?.investigation;
    const honey = honeyRecords(operations, m.graph.nodes);
    const scroll = useRef<HTMLDivElement>(null);
    useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [tab, m.history, m.selected, m.session.id]);
    return <aside className="mission-inspector" aria-label="任务详情">
        <div className="mission-control"><div className="inspector-heading"><strong>任务详情</strong><span className="inspector-scope">{m.session.scope || '未开始'}</span></div><span className={'run-state ' + m.session.status}>{m.session.remote ? agentStatus[m.session.remote.status] : status[m.session.status]}</span><div className="control-actions">{['running', 'paused'].includes(m.session.status) && <button aria-label={m.session.status === 'running' ? '暂停任务' : '继续任务'} onClick={m.toggle}>{m.session.status === 'running' ? <Pause size={14}/> : <Play size={14}/>}</button>}{m.session.remote && ['running', 'paused'].includes(m.session.remote.status) && <button aria-label="取消采集" title="取消采集并保留记录" onClick={m.stopAgent}>×</button>}<button aria-label="隐藏右侧栏" title="隐藏右侧栏" onClick={onCollapse}><PanelRightClose size={16}/></button></div></div>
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
                    {m.session.remote && <section className="agent-run-progress" aria-label="Agent采集进度"><strong>本机 Agent · {agentStatus[m.session.remote.status]}</strong><progress value={m.session.remote.processed} max={Math.max(1, m.session.remote.total)}/><small>{m.session.remote.processed} / {m.session.remote.total} 项采集 · 真实执行记录</small>{m.session.remote.error && <p role="alert">{m.session.remote.error}</p>}</section>}
                    <StageGate mission={m}/>
                    {m.operation && <section className="operation-details"><div className="panel-title"><h2>操作输出</h2><span>{m.operation.id}</span></div><h3>{m.operation.title}</h3><p>{m.operation.output}</p><dl><dt>证据</dt><dd>{m.operation.evidence}</dd><dt>输入</dt><dd>{m.operation.nodeId ?? m.session.scope}</dd><dt><Database size={13}/>来源</dt><dd>{m.operation.source}</dd></dl><button onClick={() => onAsk('解释此操作与证据')}>询问此操作 ↗</button></section>}
                    <Timeline session={m.session} cursor={m.cursor} historical={m.history !== null} onInspect={m.inspect} onLatest={m.latest}/>
                </>}
                {tab === 'node' && <section className="node-details"><div className="panel-title"><h2>节点信息</h2><span>{m.node ? '已选中' : '未选择'}</span></div>{m.node ? <><h3>{m.node.name}<span>{m.node.type}</span></h3><dl><dt><Globe size={13}/>地址</dt><dd>{m.node.ip}</dd><dt><Server size={13}/>服务</dt><dd>{m.node.services.join('、') || '等待分析'}</dd><dt><ShieldCheck size={13}/>状态</dt><dd>{m.node.honey ? '蜜点已标记' : m.node.risk ? '待复核' : '已发现'}</dd></dl>{m.node.honey && <button className="node-honey-button" onClick={onHoney}><Package size={14}/>查看蜜点部署信息</button>}<button className="evidence-button" onClick={() => m.node?.discoveredBy && onEvidence(m.node.discoveredBy)}>↗ 发现记录 · {m.node.discoveredBy}</button></> : <div className="inspector-empty"><Network size={30}/><p>选择拓扑节点查看信息</p></div>}</section>}
                {tab === 'honey' && <HoneyDetails records={honey} investigation={investigation} compact onExpand={onHoney}/>}
                {tab === 'trace' && <InvestigationDetails value={investigation} compact onExpand={onTrace}/>}
                {tab === 'report' && <Analysis operations={m.session.operations.slice(0, m.cursor + 1)} onExpand={onAnalysis}/>}
                {tab === 'chat' && (chat === 'right' ? <Chat session={m.session} mode={chat} onMode={onChat} onSend={onAsk} busy={m.agentThinking} onHealth={() => { void m.startHealth(); }}/> : <div className="inspector-empty"><MessageSquare size={30}/><p>{chat === 'hidden' ? '对话已隐藏' : chat === 'floating' ? '对话在浮动窗口中' : '对话已展开'}</p><button onClick={() => onChat('right')}>在此打开对话</button></div>)}
            </>}
        </div>
    </aside>;
}
