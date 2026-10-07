import { useEffect, useRef } from 'react';
import { X, PanelRight, Maximize2 } from 'lucide-react';
import type { Session } from '../model/types';
export type ChatMode = 'hidden' | 'right' | 'floating' | 'expanded';
export default function Chat({ session, mode, onMode }: {
    session: Session;
    mode: ChatMode;
    onMode: (mode: ChatMode) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null), panel = useRef<HTMLElement>(null), drag = useRef<{
        x: number;
        y: number;
        left: number;
        top: number;
    } | null>(null);
    useEffect(() => { scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); }, [session.messages.length, mode]);
    if (mode === 'hidden')
        return null;
    return <section ref={panel} className={'mission-chat ' + mode} aria-label="智能体对话"><header onPointerDown={e => { if (mode !== 'floating' || (e.target as Element).closest('button'))
        return; const r = panel.current!.getBoundingClientRect(); drag.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (!drag.current || !panel.current)
        return; panel.current.style.left = Math.max(0, Math.min(innerWidth - 340, drag.current.left + e.clientX - drag.current.x)) + 'px'; panel.current.style.top = Math.max(0, Math.min(innerHeight - 180, drag.current.top + e.clientY - drag.current.y)) + 'px'; panel.current.style.right = 'auto'; panel.current.style.bottom = 'auto'; }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}><strong>智能体对话</strong><div><button aria-label="停靠右侧" onClick={() => onMode('right')}><PanelRight size={14}/></button><button aria-label="浮动对话" onClick={() => onMode('floating')}>浮动</button><button aria-label="展开对话" onClick={() => onMode(mode === 'expanded' ? 'right' : 'expanded')}><Maximize2 size={14}/></button><button aria-label="隐藏对话" onClick={() => onMode('hidden')}><X size={14}/></button></div></header><div className="chat-messages" ref={scroll}>{session.messages.map(message => <article key={message.id} className={'chat-message ' + message.role}><small>{message.role === 'assistant' ? 'HoneyAgent' : '你'}</small><p>{message.text}</p></article>)}</div></section>;
}
