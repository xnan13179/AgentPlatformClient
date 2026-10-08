import { useRef, useState } from 'react';
import { Send, FileText, MessageSquare, List, Focus, ChevronDown, ChevronUp } from 'lucide-react';
export default function Composer({ onSend, onAskNode, onAskOperation, hasNode, hasOperation, logs, report, chat, onLogs, onReport, onChat }: {
    onSend: (text: string) => void;
    onAskNode: () => void;
    onAskOperation: () => void;
    hasNode: boolean;
    hasOperation: boolean;
    logs: boolean;
    report: boolean;
    chat: boolean;
    onLogs: () => void;
    onReport: () => void;
    onChat: () => void;
}) {
    const [input, setInput] = useState(''), [collapsed, setCollapsed] = useState(false);
    const startY = useRef<number | null>(null), dragged = useRef(false);
    function send() { if (!input.trim())
        return; onSend(input); setInput(''); }
    return <form className={'mission-composer ' + (collapsed ? 'composer-collapsed' : '')} onSubmit={e => { e.preventDefault(); send(); }}><button type="button" className="composer-handle" aria-label={collapsed ? '展开下方对话' : '收起下方对话'} onClick={() => { if(dragged.current) {dragged.current=false;return;} setCollapsed(v => !v); }} onPointerDown={e => { dragged.current=false; startY.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerUp={e => { if(startY.current !== null && Math.abs(e.clientY-startY.current)>24) { dragged.current=true; setCollapsed(e.clientY>startY.current); e.preventDefault(); } startY.current=null; }} onPointerCancel={() => {startY.current=null;}}>{collapsed ? <><ChevronUp size={13}/>展开对话</> : <><span/> <ChevronDown size={13}/></>}</button>{!collapsed && <><textarea aria-label="询问智能体" placeholder="询问当前网络、节点或历史操作…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        send();
    } }}/><div className="composer-toolbar"><div><button type="button" aria-pressed={logs} onClick={onLogs}><List size={14}/>日志</button><button type="button" aria-pressed={chat} onClick={onChat}><MessageSquare size={14}/>对话</button><button type="button" aria-pressed={report} onClick={onReport}><FileText size={14}/>报告</button><button type="button" disabled={!hasNode} onClick={onAskNode}><Focus size={14}/>问节点</button>{hasOperation && <button type="button" onClick={onAskOperation}>问此操作</button>}</div><button className="send-button" type="submit" aria-label="发送" disabled={!input.trim()}><Send size={16}/></button></div></>}</form>;
}
