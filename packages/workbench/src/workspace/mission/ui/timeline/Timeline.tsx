import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, ShieldCheck, Package, ScanEye, Check, ArrowUpRight, LoaderCircle, CirclePause, Clock3, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import OperationEvidence from './OperationEvidence';
import { stages, stageId } from '../../../../../../domain/mission.mjs';
import type { Session, Operation } from '../../model/types';

const PAGE_SIZE = 80;
const clock = new Intl.DateTimeFormat('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const TimelineEvent = memo(function TimelineEvent({ operation: op, pending, expanded, status, onOpen, onAsk, onInspect }: {
    operation: Operation; pending: boolean; expanded: boolean; status: Session['status'];
    onOpen: (id: string) => void; onAsk: (op: Operation) => void; onInspect: (op: Operation) => void;
}) {
    return <div className={'timeline-event ' + (pending ? 'event-live ' : '') + (expanded ? 'event-selected' : '')}><span className="event-connector"/><span className="event-orb">{pending ? status === 'running' ? <LoaderCircle size={10}/> : <CirclePause size={10}/> : <Check size={9}/>}</span><button className={'timeline-operation ' + (pending ? 'executing ' : '') + (expanded ? 'active' : '')} disabled={pending} aria-expanded={expanded} aria-controls={'evidence-' + op.index} onClick={() => onOpen(expanded ? '' : op.id)}><span className="timeline-event-meta"><time dateTime={op.completedAt}>{op.completedAt ? clock.format(new Date(op.completedAt)) : pending ? '等待处理' : '已记录'}</time><small>步骤 {String(op.index + 1).padStart(2, '0')}</small></span><b>{op.title.replace(/^模拟/, '')}</b><span className="timeline-event-tail">{pending ? status === 'paused' ? '等待执行' : '正在处理' : expanded ? '收起说明' : '查看证据'}<ChevronDown size={12} style={{ transform: expanded ? 'rotate(180deg)' : undefined }}/></span></button>{expanded && <OperationEvidence operation={op} onClose={() => onOpen('')} onAsk={() => onAsk(op)} onHistory={() => onInspect(op)}/>}</div>;
}, (before, after) => before.pending === after.pending && before.expanded === after.expanded
    && (!after.pending || before.status === after.status) && before.onOpen === after.onOpen
    && before.onAsk === after.onAsk && before.onInspect === after.onInspect
    && (before.operation === after.operation || !after.expanded && before.operation.id === after.operation.id
        && before.operation.title === after.operation.title && before.operation.completedAt === after.operation.completedAt));
export default function Timeline({ session, cursor, historical, onInspect, onLatest, onAsk }: {
    session: Session;
    cursor: number;
    historical: boolean;
    onInspect: (op: Operation) => void;
    onLatest: () => void;
    onAsk: (op: Operation) => void;
}) {
    const [opened, setOpened] = useState('');
    const [pages, setPages] = useState<Record<string, number>>({});
    const callbacks = useRef({ onAsk, onInspect });
    callbacks.current = { onAsk, onInspect };
    const ask = useCallback((operation: Operation) => callbacks.current.onAsk(operation), []);
    const inspect = useCallback((operation: Operation) => callbacks.current.onInspect(operation), []);
    const current = session.status === 'running' || session.status === 'paused' ? session.operations[session.completed] : undefined;
    const grouped = useMemo(() => {
        const buckets = new Map<string, Operation[]>();
        for (const operation of session.operations.slice(0, session.completed + (current ? 1 : 0))) {
            const id = stageId(operation.stage);
            if (!buckets.has(id)) buckets.set(id, []);
            buckets.get(id)!.push(operation);
        }
        return buckets;
    }, [session.operations, session.completed, current]);
    useEffect(() => {
        if (historical) {
            const operation = session.operations[cursor];
            setOpened(operation?.id || '');
            if (operation) {
                const id = stageId(operation.stage);
                const index = grouped.get(id)?.findIndex(item => item.id === operation.id) ?? -1;
                if (index >= 0) setPages(previous => previous[id] === Math.floor(index / PAGE_SIZE) ? previous
                    : { ...previous, [id]: Math.floor(index / PAGE_SIZE) });
            }
            const frame = requestAnimationFrame(() => document.getElementById('evidence-' + operation?.index)?.scrollIntoView({ block: 'nearest' }));
            return () => cancelAnimationFrame(frame);
        }
    }, [historical, cursor, session.id]);
    return <section className="mission-timeline"><div className="timeline-heading"><div><Clock3 size={17}/><h2>执行时序</h2></div><span>{session.completed}<small> / {session.operations.length}</small></span></div><progress aria-label="任务执行进度" value={session.completed} max={Math.max(1, session.operations.length)}/>{historical && <button className="latest-button" onClick={onLatest}>返回最新拓扑<ArrowUpRight size={13}/></button>}
        <div className="timeline-spine">{stages.map((stage, stageIndex) => {
            const operations = grouped.get(stage.id) ?? [];
            if (!operations.length)
                return null;
            const pageCount = Math.ceil(operations.length / PAGE_SIZE);
            const page = Math.min(pages[stage.id] ?? pageCount - 1, pageCount - 1);
            const offset = page * PAGE_SIZE;
            const active = stageId(current?.stage) === stage.id;
            const Icon = ({ topology: Layers, health: ShieldCheck, deployment: Package, trace: ScanEye } as Record<string, typeof Layers>)[stage.id] ?? Layers;
            return <details key={stage.id} className={'timeline-stage ' + (active ? 'stage-active' : 'stage-done')} data-stage={stage.id} open>
                <summary><span className="timeline-stage-orb"><Icon size={16}/></span><strong>{stage.label}<small>PHASE {String(stageIndex + 1).padStart(2, '0')}</small></strong><span className="timeline-stage-state">{active ? session.status === 'paused' ? '待继续' : '执行中' : <Check size={13}/>}</span></summary>
                {pageCount > 1 && <div className="timeline-page-controls" aria-label={stage.label + '记录翻页'}>
                    <button aria-label={'更早的' + stage.label + '记录'} disabled={page === 0} onClick={() => setPages(previous => ({ ...previous, [stage.id]: page - 1 }))}><ChevronLeft size={13}/></button>
                    <span>{offset + 1}–{Math.min(offset + PAGE_SIZE, operations.length)} / {operations.length}</span>
                    <button aria-label={'更后的' + stage.label + '记录'} disabled={page === pageCount - 1} onClick={() => setPages(previous => ({ ...previous, [stage.id]: page + 1 }))}><ChevronRight size={13}/></button>
                </div>}
                <div className="timeline-events">{operations.slice(offset, offset + PAGE_SIZE).map(op => <TimelineEvent key={op.id} operation={op} pending={op.index >= session.completed} expanded={opened === op.id} status={session.status} onOpen={setOpened} onAsk={ask} onInspect={inspect}/>)}</div>
            </details>;
        })}</div>
    </section>;
}
