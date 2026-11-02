import { useEffect, useRef, useState } from 'react';
import { X, PanelRight, Maximize2, Minimize2, ArrowUp, Bot, User, FileSearch, Sparkles, ChevronRight, Check, Activity, Network, ShieldCheck, FileText } from 'lucide-react';
import { conversationMessages, missionSummary, projectGraph, stages } from '../../../../../../domain/mission.mjs';
import type { Session } from '../../model/types';
export type ChatMode = 'hidden' | 'right' | 'floating' | 'expanded' | 'workspace';
export default function Chat({ session, mode, onMode, onSend, onDetails, onReport, onHealth, busy = false }: {
    session: Session;
    mode: ChatMode;
    onMode: (mode: ChatMode) => void;
    onSend: (text: string) => void;
    onDetails?: () => void;
    onReport?: () => void;
    onHealth?: () => void;
    busy?: boolean;
}) {
    const scroll = useRef<HTMLDivElement>(null), follow = useRef(true);
    const [input, setInput] = useState('');
    const messages = conversationMessages(session) as Session['messages'];
    const hasResult = messages.some(message => message.kind === 'result');
    const displayed = session.status === 'completed' && !hasResult ? [...messages, { id: 'legacy-result-' + session.id, role: 'assistant' as const, kind: 'result' as const, text: missionSummary(session.operations, session.completed) }] : messages;
    const graph = projectGraph(session.operations, session.completed - 1);
    const currentStage = stages.find(stage => stage.id === session.operations[session.completed]?.stage);
    const completed = session.status === 'completed';
    const percent = session.operations.length ? Math.round(session.completed / session.operations.length * 100) : 0;
    useEffect(() => { if (follow.current)
        scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); }, [displayed.length, mode]);
    useEffect(() => { follow.current = true; scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); setInput(''); }, [session.id]);
    useEffect(() => { if (mode !== 'expanded')
        return; const escape = (e: KeyboardEvent) => { if (e.key === 'Escape')
        onMode('right'); }; document.addEventListener('keydown', escape); return () => document.removeEventListener('keydown', escape); }, [mode, onMode]);
    function send(text = input) { if (!text.trim())
        return; if (busy) return; follow.current = true; onSend(text); setInput(''); }
    if (mode === 'hidden')
        return null;
    return <section className={'mission-chat ' + mode} aria-label="智能体对话">
        {mode !== 'workspace' && <header><div className="chat-title"><span className="chat-brand-icon"><Bot size={20}/></span><div><strong>TraceGrid</strong><small>{session.scope || '任务助手'}</small></div></div><div className="chat-window-actions">
            {mode === 'expanded' && <button aria-label="停靠右侧" title="返回侧栏" onClick={() => onMode('right')}><PanelRight size={16}/></button>}
            <button aria-label={mode === 'expanded' ? '还原对话' : '展开对话'} title={mode === 'expanded' ? '返回侧栏' : '全屏对话'} onClick={() => onMode(mode === 'expanded' ? 'right' : 'expanded')}>{mode === 'expanded' ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button>
            <button aria-label="隐藏对话" onClick={() => onMode('hidden')}><X size={16}/></button>
        </div></header>}
        <div className="chat-messages" ref={scroll} onScroll={() => { const el = scroll.current; if (el)
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
            {!displayed.some(message => message.role === 'user' || message.kind === 'result') && <div className="chat-empty"><span className="assistant-emblem"><Sparkles size={30}/></span><span className="eyebrow">YOUR SECURITY COPILOT</span><h2>一起，看清你的网络。</h2><p>询问资产、理解证据，让每一步行动都有依据。</p><div className="chat-suggestions">{['当前发现了哪些资产？', '哪些风险需要优先复核？', '概括当前任务进展'].map((text, i) => <button key={text} onClick={() => send(text)}>{i === 0 ? <Network size={18}/> : i === 1 ? <ShieldCheck size={18}/> : <FileText size={18}/>}<span>{text}</span><ChevronRight size={15}/></button>)}</div></div>}
            {displayed.map(message => <article key={message.id} className={'chat-message ' + message.role + (message.kind === 'result' ? ' result-message' : '')}><div className="chat-avatar">{message.role === 'assistant' ? <Sparkles size={17}/> : <User size={16}/>}</div><div className="chat-body"><small>{message.role === 'assistant' ? 'TraceGrid' : '你'}{message.kind === 'result' && <span className="result-label"><Check size={12}/>任务已完成</span>}</small><div className="message-content">{message.text.split('\n').map((line, i, lines) => {
                if (line.startsWith('以上来自'))
                    return <details key={i} className="message-source"><summary>数据来源</summary><p>{line}</p></details>;
                const evidence = /^证据：(.*)$/.exec(line);
                if (evidence)
                    return <details key={i} className="message-evidence"><summary><FileSearch size={14}/>查看引用证据</summary><code>{evidence[1]}</code></details>;
                const field = /^(类型|服务|发现记录|输入|地址|状态|来源)：(.*)$/.exec(line);
                if (field)
                    return <p key={i} className="message-field"><strong>{field[1]}</strong><span>{field[2]}</span></p>;
                if (message.role === 'assistant' && i === 0 && lines.length > 1)
                    return <h3 className="message-heading" key={i}>{line}</h3>;
                return <p className={line.startsWith('以上来自') ? 'message-provenance' : undefined} key={i}>{line || '\u00a0'}</p>;
            })}</div>{message.kind === 'result' && onReport && <button className="result-report" onClick={onReport}><FileText size={15}/>查看分析报告<ChevronRight size={14}/></button>}</div></article>)}
        </div>
        {onDetails && <div className={'task-activity ' + (completed ? 'is-complete' : '')} aria-label="任务进度"><span className="task-activity-icon">{completed ? <Check size={19}/> : <Activity size={19}/>}</span><div><strong>{completed ? '任务已完成' : session.status === 'running' ? '智能体正在执行' : session.awaitingApproval ? '下一阶段等待你的确认' : '任务已暂停'}<span>{completed ? '结果已汇总' : currentStage?.label}</span></strong><p>{graph.nodes.length} 个资产 · {session.completed} / {session.operations.length} 步<span>{percent}%</span></p><progress aria-label="任务完成进度" max={100} value={percent}/></div><button onClick={onDetails}>{completed ? '查看执行记录' : '查看任务详情'}<ChevronRight size={15}/></button></div>}
        {session.remote && onHealth && <div className="chat-health-actions"><button onClick={onHealth} disabled={session.remote.status === 'running'}><ShieldCheck size={14}/>运行本机只读体检</button><small>独立任务 · 保留检查证据</small></div>}
        {busy && <p className="chat-thinking" role="status">智能体正在读取证据并生成回答…</p>}
        <form className="chat-input" onSubmit={e => { e.preventDefault(); send(); }}><textarea aria-label="对话消息" rows={2} placeholder="向 TraceGrid 提问，或一起分析当前网络…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        send();
    } }}/><div className="chat-input-toolbar"><span><Sparkles size={14}/>TraceGrid<span className="input-context">当前任务上下文</span></span><button type="submit" aria-label="发送对话消息" disabled={busy || !input.trim()}><ArrowUp size={19}/></button></div></form><div className="chat-input-hint">Enter 发送 · Shift + Enter 换行<span>当前任务上下文</span></div>
    </section>;
}
