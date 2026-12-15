import { Network, Plus, MessageSquare, Trash2, PanelLeftClose, PanelLeftOpen, Settings as SettingsIcon, BookOpen } from 'lucide-react';
import type { Session } from '../../model/types';

const status = { draft: '待开始', running: '执行中', paused: '待确认', completed: '已完成' };
const remoteStatus = { running: '执行中', paused: '已暂停', completed: '已完成', partial: '部分完成', failed: '失败', cancelled: '已取消' };

export default function SessionRail({
    sessions,
    activeId,
    catalogOpen,
    rail,
    onToggle,
    onCreate,
    onChoose,
    onDelete,
    onCatalog,
    onSettings,
}: {
    sessions: Session[];
    activeId: string;
    catalogOpen: boolean;
    rail: boolean;
    onToggle: (value: boolean) => void;
    onCreate: () => void;
    onChoose: (id: string) => void;
    onDelete: (id: string) => void;
    onCatalog: () => void;
    onSettings: () => void;
}) {
    return <aside className="session-rail" aria-label="任务会话">
            {rail ? <>
                <div className="mission-brand">
                    <span className="brand-mark"><Network size={20}/></span>
                    <strong>TraceGrid</strong>
                    <button className="rail-toggle" aria-label="隐藏左侧栏" onClick={() => onToggle(false)}><PanelLeftClose size={16}/></button>
                </div>
                <button className="new-session" onClick={() => { onCreate(); }}><Plus size={16}/>新任务</button>
                <div className="rail-caption">任务会话 <span>{sessions.length.toString().padStart(2, '0')}</span></div>
                <div className="session-list">{sessions.map(s => {
                    const st = s.remote?.status ?? s.status;
                    const label = s.remote?.status === 'paused' && s.remote.interaction && !s.remote.interaction.answer
                        ? '等待回答'
                        : s.remote ? remoteStatus[s.remote.status] : status[s.status];
                    const steps = s.remote?.executedTools?.length || s.completed;
                    return <div key={s.id} className="session-row">
                        <button className={'session-item ' + (!catalogOpen && s.id === activeId ? 'active' : '')} onClick={() => { onChoose(s.id); }}>
                            <MessageSquare size={15}/>
                            <span>
                                <span className="session-title-line" title={s.title}>{s.title}</span>
                                <small className="session-meta-line">
                                    <span><i className={'status-dot ' + st}/>{label}</span>
                                    {steps > 0 && <em>{steps}步</em>}
                                </small>
                            </span>
                        </button>
                        <button className="delete-session" aria-label={'删除任务 ' + s.title} title="删除任务" onClick={() => onDelete(s.id)}><Trash2 size={14}/></button>
                    </div>;
                })}</div>
                <footer className="rail-footer">
                    <button className={'settings-entry' + (catalogOpen ? ' active' : '')} aria-label="能力与规则库" onClick={onCatalog}><BookOpen size={16}/><span>能力库</span></button>
                    <button className="settings-entry" aria-label="设置" onClick={onSettings}><SettingsIcon size={16}/><span>设置</span></button>
                </footer>
            </> : <>
                <button className="rail-expand" aria-label="展开左侧栏" onClick={() => onToggle(true)}><PanelLeftOpen size={18}/></button>
                <div className="rail-mini-footer">
                    <button className={'rail-settings' + (catalogOpen ? ' active' : '')} aria-label="能力与规则库" title="能力库" onClick={onCatalog}><BookOpen size={17}/></button>
                    <button className="rail-settings" aria-label="设置" title="设置" onClick={onSettings}><SettingsIcon size={17}/></button>
                </div>
            </>}
        </aside>;
}
