import { useState } from 'react';
import { ArrowUp, FileText, MessageSquare, List, Focus, Sparkles, PanelBottomClose, PanelBottomOpen, Package, Route } from 'lucide-react';
export default function Composer({ onSend, onAskNode, onAskOperation, hasNode, hasOperation, logs, report, chat, onLogs, onReport, onChat, onHoney, onTrace }: {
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
    onHoney: () => void;
    onTrace: () => void;
}) {
    const [input, setInput] = useState(''), [collapsed, setCollapsed] = useState(false);
    function send() { if (!input.trim())
        return; onSend(input); setInput(''); }
    return <form className={'mission-composer ' + (collapsed ? 'composer-collapsed' : '')} onSubmit={e => { e.preventDefault(); send(); }}>
        {!collapsed && <div className="composer-entry"><span className="composer-assistant"><Sparkles size={17}/></span><textarea aria-label="询问智能体" rows={1} placeholder="询问网络、节点或攻击链路…" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
        e.preventDefault();
        send();
    } }}/><button className="send-button" type="submit" aria-label="发送" disabled={!input.trim()}><ArrowUp size={18}/></button></div>}
        <div className="composer-toolbar"><div><button type="button" aria-pressed={logs} onClick={onLogs}><List size={13}/>日志</button><button type="button" aria-pressed={chat} onClick={onChat}><MessageSquare size={13}/>对话</button><button type="button" aria-pressed={report} onClick={onReport}><FileText size={13}/>报告</button><button type="button" onClick={onHoney}><Package size={13}/>蜜点</button><button type="button" onClick={onTrace}><Route size={13}/>溯源</button><button type="button" disabled={!hasNode} onClick={onAskNode}><Focus size={13}/>问节点</button>{hasOperation && <button type="button" onClick={onAskOperation}>问此操作</button>}</div><button type="button" className="composer-handle" aria-label={collapsed ? '展开下方对话' : '收起下方对话'} onClick={() => setCollapsed(v => !v)}>{collapsed ? <PanelBottomOpen size={14}/> : <PanelBottomClose size={14}/>}</button></div>
    </form>;
}
