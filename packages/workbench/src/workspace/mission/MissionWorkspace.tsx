import { useEffect, useState } from 'react';
import { Network, Plus, MessageSquare, ArrowLeft } from 'lucide-react';
import { useMission } from './state/useMission';
import Graph from './ui/GraphScene';
import Inspector from './ui/Inspector';
import type { InspectorTab } from './ui/Inspector';
import Chat from './ui/Chat';
import type { ChatMode } from './ui/Chat';
import Composer from './ui/Composer';
import './styles.css';
const status = { draft: '待开始', running: '执行中', paused: '已暂停', completed: '已完成' };
export default function MissionWorkspace() {
    const m = useMission(), [scope, setScope] = useState('192.0.2.0/24'), [note, setNote] = useState(''), [error, setError] = useState(''), [logs, setLogs] = useState(true), [tab, setTab] = useState<InspectorTab>('timeline'), [chat, setChat] = useState<ChatMode>('hidden');
    const ready = m.session.status !== 'draft';
    useEffect(() => { document.querySelector('.mission-logs>div')?.scrollTo({top:100000}); }, [m.cursor, logs]);
    function showChat(mode: ChatMode) { setChat(mode); if (mode === 'right') setTab('chat'); }
    function selectTab(next: InspectorTab) { setTab(next); if (next === 'chat' && chat === 'hidden') setChat('right'); }
    function ask(text: string, target: 'auto' | 'node' = 'auto') { m.ask(text, target); if (chat === 'hidden' || chat === 'right') showChat('right'); }
    function evidence(id: string) { const op = m.session.operations.find(op => op.id === id); if (op) { m.inspect(op); setTab('timeline'); } }
    return <div className="mission-shell"><aside className="session-rail" aria-label="任务会话"><div className="mission-brand"><Network size={22}/><strong>HoneyAgent</strong></div><button className="new-session" onClick={() => { m.create(); setChat('hidden'); setTab('timeline'); }}><Plus size={16}/>新任务</button><div className="rail-caption">任务会话 <span>{m.sessions.length}</span></div><div className="session-list">{m.sessions.map(s => <button key={s.id} className={'session-item ' + (s.id === m.session.id ? 'active' : '')} onClick={() => { m.choose(s.id); setTab('timeline'); }}><MessageSquare size={15}/><span>{s.title}<small><i className={'status-dot ' + s.status}/>{status[s.status]}{s.scope && ' · ' + s.scope}</small></span></button>)}</div><footer><i className="status-dot"/>本地模拟</footer></aside>
 <main className="mission-center">
 {m.storageError && <div role="alert" className="mission-error">{m.storageError}</div>}
 {!ready ? <div className="setup-area"><form className="mission-setup" onSubmit={e => { e.preventDefault(); setError(m.start(scope, note)); }}><div className="setup-icon"><Network size={30}/></div><h1>开启网络任务</h1><p>输入网段或主机，开始智能体模拟流程</p><label>任务范围<input aria-label="任务范围" value={scope} onChange={e => setScope(e.target.value)} placeholder="192.0.2.0/24 或 192.0.2.10" required/></label><details><summary>主机配置</summary><label>配置备注<textarea aria-label="主机配置备注" value={note} onChange={e => setNote(e.target.value)} placeholder="系统、管理方式等非敏感信息"/><small>本机保存，请勿填写密码或密钥</small></label></details>{error && <p className="mission-error" role="alert">{error}</p>}<button className="accent-button" type="submit">开始模拟任务 →</button></form></div> : <><div className="topology-header"><div><i className={'live-dot ' + (m.history !== null ? 'history' : '')}/><strong>{m.history === null ? '实时拓扑' : '历史快照'}</strong><span>{m.graph.nodes.length} 节点 / {m.graph.links.length} 连接</span></div>{m.history !== null && <button onClick={m.latest}><ArrowLeft size={13}/>返回最新</button>}</div><Graph nodes={m.graph.nodes} links={m.graph.links} selected={m.selected} onSelect={id => { m.setSelected(id); setTab('node'); }} onEvidence={evidence}/>
 {logs && <section className="mission-logs" aria-label="操作日志"><header><strong>操作日志</strong><span>{m.cursor + 1} 条</span></header><div>{m.session.operations.slice(0, m.cursor + 1).map(op => <button key={op.id} onClick={() => { m.inspect(op); setTab('timeline'); }}><time>{op.id}</time><b>{op.title}</b><span>{op.output}</span></button>)}</div></section>}
 {chat === 'expanded' && <Chat session={m.session} mode={chat} onMode={showChat}/>}
 <Composer key={m.session.id} onSend={ask} onAskNode={() => ask('解释选中节点及其发现依据', 'node')} onAskOperation={() => ask('解释当前历史操作的输入、输出与证据')} hasNode={!!m.node} hasOperation={!!m.operation} logs={logs} report={tab === 'report'} chat={tab === 'chat' || chat === 'floating' || chat === 'expanded'} onLogs={() => setLogs(v => !v)} onReport={() => setTab(t => t === 'report' ? 'timeline' : 'report')} onChat={() => { if (tab === 'chat' || chat === 'floating' || chat === 'expanded') { setChat('hidden'); setTab('timeline'); } else showChat('right'); }}/></>}
 </main><Inspector mission={m} tab={tab} onTab={selectTab} chat={chat} onChat={showChat} onEvidence={evidence} onAsk={ask}/>{chat === 'floating' && <Chat session={m.session} mode={chat} onMode={showChat}/>}</div>;
}
