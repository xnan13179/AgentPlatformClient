import { useEffect, useState } from 'react';
import { Layers, ShieldCheck, Package, ScanEye, Check, ArrowUpRight, LoaderCircle, CirclePause, Clock3, ChevronDown } from 'lucide-react';
import OperationEvidence from './OperationEvidence';
import { stages, stageId } from '../../../../../../domain/mission.mjs';
import type { Session, Operation } from '../../model/types';
export default function Timeline({ session, cursor, historical, onInspect, onLatest, onAsk }: {
    session: Session;
    cursor: number;
    historical: boolean;
    onInspect: (op: Operation) => void;
    onLatest: () => void;
    onAsk: (op: Operation) => void;
}) {
    const [opened, setOpened] = useState('');
    useEffect(() => {
        if (historical) {
            const operation = session.operations[cursor];
            setOpened(operation?.id || '');
            const frame = requestAnimationFrame(() => document.getElementById('evidence-' + operation?.index)?.scrollIntoView({ block: 'nearest' }));
            return () => cancelAnimationFrame(frame);
        }
    }, [historical, cursor, session.id]);
    const current = session.status === 'running' || session.status === 'paused' ? session.operations[session.completed] : undefined;
    const visible = session.operations.slice(0, session.completed + (current ? 1 : 0));
    return <section className="mission-timeline"><div className="timeline-heading"><div><Clock3 size={17}/><h2>执行时序</h2></div><span>{session.completed}<small> / {session.operations.length}</small></span></div><progress aria-label="任务执行进度" value={session.completed} max={Math.max(1, session.operations.length)}/>{historical && <button className="latest-button" onClick={onLatest}>返回最新拓扑<ArrowUpRight size={13}/></button>}
        <div className="timeline-spine">{stages.map((stage, stageIndex) => {
            const operations = visible.filter(op => stageId(op.stage) === stage.id);
            if (!operations.length)
                return null;
            const active = stageId(current?.stage) === stage.id;
            const Icon = ({ topology: Layers, health: ShieldCheck, deployment: Package, trace: ScanEye } as Record<string, typeof Layers>)[stage.id] ?? Layers;
            return <details key={stage.id} className={'timeline-stage ' + (active ? 'stage-active' : 'stage-done')} data-stage={stage.id} open>
                <summary><span className="timeline-stage-orb"><Icon size={16}/></span><strong>{stage.label}<small>PHASE {String(stageIndex + 1).padStart(2, '0')}</small></strong><span className="timeline-stage-state">{active ? session.status === 'paused' ? '待继续' : '执行中' : <Check size={13}/>}</span></summary>
                <div className="timeline-events">{operations.map(op => {
                    const pending = op.index >= session.completed;
                    const expanded = opened === op.id;
                    return <div key={op.id} className={'timeline-event ' + (pending ? 'event-live ' : '') + (expanded ? 'event-selected' : '')}><span className="event-connector"/><span className="event-orb">{pending ? session.status === 'running' ? <LoaderCircle size={10}/> : <CirclePause size={10}/> : <Check size={9}/>}</span><button className={'timeline-operation ' + (pending ? 'executing ' : '') + (expanded ? 'active' : '')} disabled={pending} aria-expanded={expanded} aria-controls={'evidence-' + op.index} onClick={() => setOpened(expanded ? '' : op.id)}><span className="timeline-event-meta"><time dateTime={op.completedAt}>{op.completedAt ? new Date(op.completedAt).toLocaleTimeString('zh-CN', { hour12: false }) : pending ? '等待处理' : '已记录'}</time><small>步骤 {String(op.index + 1).padStart(2, '0')}</small></span><b>{op.title.replace(/^模拟/, '')}</b><span className="timeline-event-tail">{pending ? session.status === 'paused' ? '等待执行' : '正在处理' : expanded ? '收起说明' : '查看证据'}<ChevronDown size={12} style={{ transform: expanded ? 'rotate(180deg)' : undefined }}/></span></button>{expanded && <OperationEvidence operation={op} onClose={() => setOpened('')} onAsk={() => onAsk(op)} onHistory={() => onInspect(op)}/>}</div>;
                })}</div>
            </details>;
        })}</div>
    </section>;
}
