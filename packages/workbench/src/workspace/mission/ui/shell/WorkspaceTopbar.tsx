import { BarChart3, Network, Pause, Play, Server, ShieldAlert, Wrench } from 'lucide-react';
import type { MissionNode, Operation, Session } from '../../model/types';

export type TaskTab = 'topology' | 'assets' | 'findings' | 'overview';

const STATUS_LABEL: Record<string, string> = {
    draft: '待开始', running: '执行中', paused: '已暂停',
    completed: '已完成', partial: '部分完成', failed: '失败', cancelled: '已取消',
};

export default function WorkspaceTopbar({
    session,
    nodes,
    operations,
    activeTab,
    onTab,
    onOpenTools,
    onToggleRun,
}: {
    session: Session;
    nodes: MissionNode[];
    operations: Operation[];
    activeTab: TaskTab;
    onTab: (tab: TaskTab) => void;
    onOpenTools: () => void;
    onToggleRun: () => void;
}) {
    const remote = session.remote;
    const statusKey = remote?.status ?? session.status;
    const waitingAnswer = remote?.status === 'paused' && Boolean(remote.interaction && !remote.interaction.answer);
    const statusText = waitingAnswer ? '等待回答' : (STATUS_LABEL[statusKey] || '进行中');

    const assetCount = nodes.filter(n => n.id !== 'agent-observer').length;
    const findingIds = new Set<string>();
    let highCount = 0;
    for (const op of operations) {
        for (const f of op.assessment?.findings || []) {
            const key = `${op.nodeId || ''}:${f.id}`;
            if (findingIds.has(key)) continue;
            findingIds.add(key);
            if (f.severity === 'high' || f.severity === 'critical') highCount += 1;
        }
    }
    const findingCount = findingIds.size;
    const canToggle = statusKey === 'running' || statusKey === 'paused';

    return <header className="mission-topbar" aria-label="当前任务工作栏">
        <div className="topbar-left">
            <strong className="topbar-title" title={session.title}>{session.scope || session.title}</strong>
            <span className={'topbar-status-pill ' + statusKey}>
                <i className={'status-dot ' + statusKey}/>{statusText}
            </span>
        </div>

        <nav className="topbar-tabs" role="tablist" aria-label="当前任务视图">
            <button type="button" role="tab" aria-selected={activeTab === 'topology'} onClick={() => onTab('topology')}>
                <Network size={14}/><span>拓扑</span>
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'assets'} onClick={() => onTab('assets')}>
                <Server size={14}/><span>资产</span>
                {assetCount > 0 && <em>{assetCount}</em>}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'findings'} onClick={() => onTab('findings')}>
                <ShieldAlert size={14}/><span>问题</span>
                {findingCount > 0 && <em className={highCount > 0 ? 'danger' : 'warn'}>{findingCount}</em>}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'overview'} onClick={() => onTab('overview')}>
                <BarChart3 size={14}/><span>总览</span>
            </button>
        </nav>

        <div className="topbar-actions">
            <button type="button" className="topbar-btn" onClick={onOpenTools} title="选择或重跑当前任务功能">
                <Wrench size={13}/><span>功能重跑</span>
            </button>
            {canToggle && <button type="button" className="topbar-btn primary" onClick={onToggleRun}>
                {statusKey === 'running' ? <Pause size={13}/> : <Play size={13}/>}
                <span>{statusKey === 'running' ? '暂停' : '继续'}</span>
            </button>}
        </div>
    </header>;
}
