import { useEffect, useRef } from 'react';
import { Activity, Network, FileText, MessageSquare, Pause, Play } from 'lucide-react';
import type { useMission } from '../state/useMission';
import Chat from './Chat';
import type { ChatMode } from './Chat';
import Timeline from './Timeline';

export type InspectorTab = 'timeline' | 'node' | 'report' | 'chat';
const tabs = [
    { id: 'timeline', label: '轨迹', icon: Activity },
    { id: 'node', label: '节点', icon: Network },
    { id: 'report', label: '报告', icon: FileText },
    { id: 'chat', label: '对话', icon: MessageSquare },
] as const;
const status = { draft: '待开始', running: '执行中', paused: '已暂停', completed: '已完成' };

export default function Inspector({ mission: m, tab, onTab, chat, onChat, onEvidence, onAsk }: {
    mission: ReturnType<typeof useMission>;
    tab: InspectorTab;
    onTab: (tab: InspectorTab) => void;
    chat: ChatMode;
    onChat: (mode: ChatMode) => void;
    onEvidence: (id: string) => void;
    onAsk: (text: string) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null);
    useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [tab, m.history, m.selected, m.session.id]);
    return <aside className="mission-inspector" aria-label="任务详情">
        <div className="mission-control"><span className="simulation-badge">模拟</span><span className={'run-state ' + m.session.status}>{status[m.session.status]}</span>{['running', 'paused'].includes(m.session.status) && <button aria-label={m.session.status === 'running' ? '暂停任务' : '继续任务'} onClick={m.toggle}>{m.session.status === 'running' ? <Pause size={14}/> : <Play size={14}/>}</button>}</div>
        <div className="inspector-tabs" role="tablist" aria-label="详情内容">{tabs.map(({ id, label, icon: Icon }) => <button key={id} id={'tab-' + id} role="tab" aria-selected={tab === id} aria-controls={'panel-' + id} onClick={() => onTab(id)} onKeyDown={e => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
            e.preventDefault();
            const index = tabs.findIndex(t => t.id === id);
            const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            onTab(tabs[next].id); document.getElementById('tab-' + tabs[next].id)?.focus();
        }} tabIndex={tab === id ? 0 : -1}><Icon size={16}/>{label}</button>)}</div>
        <div ref={scroll} className={'inspector-content tab-' + tab} role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab}>
            {m.session.status === 'draft' ? <div className="inspector-empty"><strong>等待任务开始</strong><p>执行后生成拓扑与操作记录</p></div> : <>
                {tab === 'timeline' && <>
                    {m.operation && <section className="operation-details"><div className="panel-title"><h2>操作输出</h2><span>{m.operation.id}</span></div><h3>{m.operation.title}</h3><p>{m.operation.output}</p><dl><dt>证据</dt><dd>{m.operation.evidence}</dd><dt>输入</dt><dd>{m.operation.nodeId ?? m.session.scope}</dd><dt>来源</dt><dd>{m.operation.source}</dd></dl><button onClick={() => onAsk('解释此操作与证据')}>询问此操作 ↗</button></section>}
                    <Timeline session={m.session} cursor={m.cursor} historical={m.history !== null} onInspect={m.inspect} onLatest={m.latest}/>
                </>}
                {tab === 'node' && <section className="node-details"><div className="panel-title"><h2>节点信息</h2><span>{m.node ? '已选中' : '未选择'}</span></div>{m.node ? <><h3>{m.node.name}<span>{m.node.type}</span></h3><dl><dt>地址</dt><dd>{m.node.ip}</dd><dt>服务</dt><dd>{m.node.services.join('、') || '等待分析'}</dd><dt>状态</dt><dd>{m.node.honey ? '模拟蜜点已布置' : m.node.risk ? '风险待复核' : '模拟资产'}</dd><dt>来源</dt><dd>{m.node.source}</dd></dl><button className="evidence-button" onClick={() => m.node?.discoveredBy && onEvidence(m.node.discoveredBy)}>↗ 发现记录 · {m.node.discoveredBy}</button></> : <div className="inspector-empty"><Network size={30}/><p>选择拓扑节点查看信息</p></div>}</section>}
                {tab === 'report' && <section className="mission-report" aria-label="分析报告"><div className="panel-title"><h2>分析报告</h2><span>当前快照</span></div><h3>{m.session.scope}</h3><div className="report-metrics"><div><strong>{m.graph.nodes.length}</strong><span>资产</span></div><div><strong>{m.graph.links.length}</strong><span>连接</span></div><div><strong>{m.graph.nodes.filter(n => n.risk).length}</strong><span>待复核</span></div><div><strong>{m.graph.nodes.filter(n => n.honey).length}</strong><span>模拟蜜点</span></div></div><p>已生成 {m.session.completed} 次操作记录。</p><small>合成数据，未验证漏洞或攻击者身份。</small></section>}
                {tab === 'chat' && (chat === 'right' ? <Chat session={m.session} mode={chat} onMode={onChat}/> : <div className="inspector-empty"><MessageSquare size={30}/><p>{chat === 'hidden' ? '对话已隐藏' : chat === 'floating' ? '对话在浮动窗口中' : '对话已展开'}</p><button onClick={() => onChat('right')}>在此打开对话</button></div>)}
            </>}
        </div>
    </aside>;
}
