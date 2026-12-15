import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, Radio, ArrowUpRight, Search } from 'lucide-react';
import { stages, stageId } from '../../../../../../domain/mission.mjs';
import type { Operation } from '../../model/types';
import useLogHeight from './useLogHeight';

const ROW_HEIGHT = 32, OVERSCAN = 8;
const clock = new Intl.DateTimeFormat('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const category = (op: Operation) => op.stage === 'trace' ? 'EVENT' : op.change.patch?.risk ? 'WARN' : 'INFO';
const LogRow = memo(function LogRow({ operation: op, odd, onInspect }: {
    operation: Operation; odd: boolean; onInspect: (op: Operation) => void;
}) {
    const level = category(op);
    return <li className={'log-row ' + level.toLowerCase() + (odd ? ' log-row-alt' : '')}><time dateTime={op.completedAt}>{op.completedAt ? clock.format(new Date(op.completedAt)) : '—'}</time><span className={'log-level ' + level.toLowerCase()}>{level}</span><button title={'查看探测说明 · ' + op.title} onClick={() => onInspect(op)}><span>{op.title.replace(/^模拟/, '')}</span><small>{stages.find(stage => stage.id === stageId(op.stage))?.label}</small><ArrowUpRight size={12}/></button></li>;
}, (before, after) => before.odd === after.odd && before.onInspect === after.onInspect
    && before.operation.id === after.operation.id && before.operation.title === after.operation.title
    && before.operation.completedAt === after.operation.completedAt && before.operation.stage === after.operation.stage
    && category(before.operation) === category(after.operation));
export default function Logs({ operations, onInspect }: {
    operations: Operation[];
    onInspect: (op: Operation) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null), follow = useRef(true), drag = useRef<{
        y: number;
        height: number;
    } | null>(null);
    const { ref, height, minHeight, maxHeight, setHeight } = useLogHeight();
    const [level, setLevel] = useState('ALL'), [collapsed, setCollapsed] = useState(false), [query, setQuery] = useState('');
    const [viewport, setViewport] = useState({ top: 0, height: 150 });
    const frame = useRef(0), inspectRef = useRef(onInspect);
    inspectRef.current = onInspect;
    const inspect = useCallback((op: Operation) => inspectRef.current(op), []);
    const visible = useMemo(() => {
        const search = query.toLowerCase();
        return operations.filter(op => (level === 'ALL' || category(op) === level)
            && `${op.title} ${op.id} ${op.nodeId ?? ''}`.toLowerCase().includes(search));
    }, [operations, level, query]);
    const updateViewport = useCallback(() => {
        const element = scroll.current;
        if (element) setViewport(previous => previous.top === element.scrollTop && previous.height === element.clientHeight
            ? previous : { top: element.scrollTop, height: element.clientHeight });
    }, []);
    useLayoutEffect(() => {
        const element = scroll.current;
        if (!element) return;
        if (follow.current) element.scrollTop = element.scrollHeight;
        updateViewport();
        const observer = new ResizeObserver(updateViewport);
        observer.observe(element);
        return () => observer.disconnect();
    }, [collapsed, height, visible.length, level, query, updateViewport]);
    useEffect(() => () => cancelAnimationFrame(frame.current), []);
    // Only visible rows enter React/DOM; spacer height preserves the complete scrollback.
    const first = Math.max(0, Math.min(visible.length, Math.floor(viewport.top / ROW_HEIGHT) - OVERSCAN));
    const last = Math.min(visible.length, Math.ceil((viewport.top + viewport.height) / ROW_HEIGHT) + OVERSCAN);
    return <section ref={ref} className={'mission-logs docked-logs ' + (collapsed ? 'collapsed' : '')} aria-label="操作日志" style={{ height: collapsed ? 38 : height }}>
        {!collapsed && <div className="log-resizer" role="separator" aria-label="调整日志高度" aria-orientation="horizontal" aria-valuemin={minHeight} aria-valuemax={maxHeight} aria-valuenow={height} tabIndex={0} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setHeight(height + (e.key === 'ArrowUp' ? 24 : -24));
    } }} onPointerDown={e => { drag.current = { y: e.clientY, height }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (drag.current)
        setHeight(drag.current.height + drag.current.y - e.clientY); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}/>}
        <header><strong><span className="log-terminal-icon"><Terminal size={14}/></span>运行日志<span className="log-stream-label"><Radio size={10}/>LIVE</span></strong><div><label className="log-search"><Search size={12}/><input aria-label="搜索日志" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索记录"/></label><select aria-label="日志等级" value={level} onChange={e => setLevel(e.target.value)}><option value="ALL">全部</option><option value="INFO">信息</option><option value="WARN">风险</option><option value="EVENT">事件</option></select><span className="log-count">{visible.length}</span><button aria-label={collapsed ? '展开日志' : '收起日志'} onClick={() => setCollapsed(v => !v)}>{collapsed ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button></div></header>
        {!collapsed && <div className="log-scroll" ref={scroll} onScroll={() => { const el = scroll.current; if (el)
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(updateViewport);
    }}><ol className="log-lines">{first > 0 && <li role="presentation" className="log-spacer" style={{ height: first * ROW_HEIGHT }}/>} {visible.slice(first, last).map((op, index) => <LogRow key={op.id} operation={op} odd={(first + index) % 2 === 1} onInspect={inspect}/>)}{last < visible.length && <li role="presentation" className="log-spacer" style={{ height: (visible.length - last) * ROW_HEIGHT }}/>}</ol>{!visible.length && <p className="log-empty">{query || level !== 'ALL' ? '没有匹配的记录' : '等待任务事件…'}</p>}</div>}
    </section>;
}
