import { Network, Plus, MessageSquare, Trash2, PanelLeftClose, PanelLeftOpen, Sparkles, Settings as SettingsIcon } from 'lucide-react';
import type { Session } from '../../model/types';
const status = { draft: '待开始', running: '执行中', paused: '待确认', completed: '已完成' };
const remoteStatus = { running: '执行中', paused: '已暂停', completed: '已完成', partial: '部分完成', failed: '执行失败', cancelled: '已取消' };
export default function SessionRail({ sessions, activeId, rail, onToggle, onCreate, onChoose, onDelete, onSettings }: {
    sessions: Session[];
    activeId: string;
    rail: boolean;
    onToggle: (value: boolean) => void;
    onCreate: () => void;
    onChoose: (id: string) => void;
    onDelete: (id: string) => void;
    onSettings: () => void;
}) {
    return <aside className="session-rail" aria-label="任务会话">
            {rail ? <>
                <div className="mission-brand"><span className="brand-mark"><Network size={22}/></span><strong>TraceGrid</strong><button className="rail-toggle" aria-label="隐藏左侧栏" onClick={() => onToggle(false)}><PanelLeftClose size={17}/></button></div>
                <div className="brand-caption">智能安全工作空间</div>
                <button className="new-session" onClick={() => { onCreate(); }}><Plus size={18}/>新任务<Sparkles size={15}/></button>
                <div className="rail-caption">任务会话 <span>{sessions.length.toString().padStart(2, '0')}</span></div>
                <div className="session-list">{sessions.map(s => <div key={s.id} className="session-row">
                    <button className={'session-item ' + (s.id === activeId ? 'active' : '')} onClick={() => { onChoose(s.id); }}><MessageSquare size={17}/><span>{s.title}<small><i className={'status-dot ' + (s.remote?.status ?? s.status)}/>{s.remote ? remoteStatus[s.remote.status] : status[s.status]}</small></span></button>
                    <button className="delete-session" aria-label={'删除任务 ' + s.title} title="删除任务" onClick={() => onDelete(s.id)}><Trash2 size={15}/></button>
                </div>)}</div>
                <footer><button className="settings-entry" aria-label="设置" onClick={() => onSettings()}><SettingsIcon size={18}/><span>设置</span></button></footer>
            </> : <><button className="rail-expand" aria-label="展开左侧栏" onClick={() => onToggle(true)}><PanelLeftOpen size={18}/></button><button className="rail-settings" aria-label="设置" onClick={() => onSettings()}><SettingsIcon size={17}/></button></>}
        </aside>;
}
