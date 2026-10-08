import { useEffect, useRef, useState } from 'react';
import { X, PanelRight, Maximize2, Minimize2, ArrowUp, Bot, User, FileSearch, AppWindow } from 'lucide-react';
import type { Session } from '../model/types';
export type ChatMode = 'hidden' | 'right' | 'floating' | 'expanded';
export default function Chat({ session, mode, onMode, onSend }: {
    session: Session; mode: ChatMode; onMode: (mode: ChatMode) => void; onSend: (text: string) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null), follow = useRef(true);
    const [input, setInput] = useState('');
    useEffect(() => { if (follow.current) scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); }, [session.messages.length, mode]);
    useEffect(() => { follow.current = true; scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); setInput(''); }, [session.id]);
    useEffect(() => { if (mode !== 'expanded') return; const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') onMode('right'); }; document.addEventListener('keydown', escape); return () => document.removeEventListener('keydown', escape); }, [mode, onMode]);
    function send() { if (!input.trim()) return; follow.current = true; onSend(input); setInput(''); }
    if (mode === 'hidden') return null;
    return <section className={'mission-chat ' + mode} aria-label="智能体对话">
        <header><div className="chat-title"><span className="chat-brand-icon"><Bot size={20}/></span><div><strong>HoneyAgent</strong><small>{session.scope || '任务助手'}</small></div></div><div className="chat-window-actions">
            <button aria-label="停靠右侧" title="停靠右侧" onClick={() => onMode('right')}><PanelRight size={16}/></button>
            <button aria-label="浮动对话" title="独立窗口" onClick={() => onMode('floating')}><AppWindow size={16}/></button>
            <button aria-label="展开对话" title={mode === 'expanded' ? '还原对话' : '全页对话'} onClick={() => onMode(mode === 'expanded' ? 'right' : 'expanded')}>{mode === 'expanded' ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button>
            <button aria-label="隐藏对话" title="关闭对话" onClick={() => onMode('hidden')}><X size={16}/></button>
        </div></header>
        <div className="chat-messages" ref={scroll} onScroll={() => { const el = scroll.current; if (el) follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
            {!session.messages.length && <div className="chat-empty"><Bot size={32}/><h2>一起理解当前网络</h2><p>询问资产、操作记录或当前拓扑。</p></div>}
            {session.messages.map(message => <article key={message.id} className={'chat-message ' + message.role}><div className="chat-avatar">{message.role === 'assistant' ? <Bot size={16}/> : <User size={16}/>}</div><div className="chat-body"><small>{message.role === 'assistant' ? 'HoneyAgent' : '你'}</small><div className="message-content">{message.text.split('\n').map((line, i, lines) => {
                const evidence=/^证据：(.*)$/.exec(line);
                if(evidence) return <div key={i} className="message-evidence"><FileSearch size={13}/><span>证据</span><code>{evidence[1]}</code></div>;
                const match=/^(类型|服务|发现记录|输入|地址|状态|来源)：(.*)$/.exec(line);
                if(match) return <p key={i} className="message-field"><strong>{match[1]}</strong><span>{match[2]}</span></p>;
                if(message.role==='assistant' && i===0 && lines.length>1) return <h3 className="message-heading" key={i}>{line}</h3>;
                return <p className={line.startsWith('以上来自')?'message-provenance':undefined} key={i}>{line || '\u00a0'}</p>;
            })}</div></div></article>)}
        </div>
        <form className="chat-input" onSubmit={e => { e.preventDefault(); send(); }}><textarea aria-label="对话消息" rows={2} placeholder="询问任务、节点或分析结论…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}/><button type="submit" aria-label="发送对话消息" disabled={!input.trim()}><ArrowUp size={19}/></button></form>
    </section>;
}
