import { stages } from '../../../../../domain/mission.mjs';
import type { Session, Operation } from '../model/types';

export default function Timeline({ session, cursor, historical, onInspect, onLatest }: {
    session: Session;
    cursor: number;
    historical: boolean;
    onInspect: (op: Operation) => void;
    onLatest: () => void;
}) {
    // Only emitted results and the agent's current action enter the timeline.
    const current = session.status === 'running' || session.status === 'paused'
        ? session.operations[session.completed] : undefined;
    const visible = session.operations.slice(0, session.completed + (current ? 1 : 0));
    return <section className="mission-timeline">
        <div className="panel-title"><h2>智能体执行轨迹</h2><span>{session.completed} 次操作</span></div>
        <button className={'latest-button ' + (!historical ? 'active' : '')} onClick={onLatest}>实时拓扑 <span>最新</span></button>
        {stages.map(stage => {
            const operations = visible.filter(op => op.stage === stage.id);
            if (!operations.length) return null;
            const active = current?.stage === stage.id;
            return <details key={stage.id} className="timeline-stage" open>
                <summary><i className={active ? 'running' : 'done'}/><strong>{stage.label}</strong><small>{active ? session.status === 'paused' ? '已暂停' : '执行中' : '已完成'}</small></summary>
                <div>{operations.map(op => {
                    const pending = op.index >= session.completed;
                    return <button key={op.id} className={'timeline-operation ' + (pending ? 'executing ' : '') + (historical && op.index === cursor ? 'active' : '')} disabled={pending} onClick={() => onInspect(op)}>
                        <span className="operation-dot"/><span><b>{op.title}</b><small>{op.id} · {pending ? session.status === 'paused' ? '已暂停' : '智能体正在执行' : '查看输出与快照'}</small></span>
                    </button>;
                })}</div>
            </details>;
        })}
    </section>;
}
