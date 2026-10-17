import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, Radio, ArrowUpRight, Search } from 'lucide-react';
import { stages, stageId } from '../../../../../../domain/mission.mjs';
import type { Operation } from '../../model/types';
export default function Logs({ operations, onInspect }: {
    operations: Operation[];
    onInspect: (op: Operation) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null), follow = useRef(true), drag = useRef<{
        y: number;
        height: number;
    } | null>(null);
    const [height, setHeight] = useState(144), [level, setLevel] = useState('ALL'), [collapsed, setCollapsed] = useState(false), [query, setQuery] = useState('');
    const maxHeight = Math.min(280, innerHeight * .35);
    const category = (op: Operation) => op.stage === 'trace' ? 'EVENT' : op.change.patch?.risk ? 'WARN' : 'INFO';
    const visible = operations.filter(op => (level === 'ALL' || category(op) === level) && `${op.title} ${op.id} ${op.nodeId ?? ''}`.toLowerCase().includes(query.toLowerCase()));
    useEffect(() => { if (follow.current)
        scroll.current?.scrollTo({ top: scroll.current.scrollHeight }); }, [operations.length, collapsed, level, query]);
    return <section className={'mission-logs docked-logs ' + (collapsed ? 'collapsed' : '')} aria-label="操作日志" style={{ height: collapsed ? 38 : height }}>
        {!collapsed && <div className="log-resizer" role="separator" aria-label="调整日志高度" aria-orientation="horizontal" aria-valuemin={120} aria-valuemax={Math.round(maxHeight)} aria-valuenow={height} tabIndex={0} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        setHeight(h => Math.max(120, Math.min(maxHeight, h + (e.key === 'ArrowUp' ? 24 : -24))));
    } }} onPointerDown={e => { drag.current = { y: e.clientY, height }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (drag.current)
        setHeight(Math.max(120, Math.min(maxHeight, drag.current.height + drag.current.y - e.clientY))); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}/>}
        <header><strong><span className="log-terminal-icon"><Terminal size={14}/></span>运行日志<span className="log-stream-label"><Radio size={10}/>LIVE</span></strong><div><label className="log-search"><Search size={12}/><input aria-label="搜索日志" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索记录"/></label><select aria-label="日志等级" value={level} onChange={e => setLevel(e.target.value)}><option value="ALL">全部</option><option value="INFO">信息</option><option value="WARN">风险</option><option value="EVENT">事件</option></select><span className="log-count">{visible.length}</span><button aria-label={collapsed ? '展开日志' : '收起日志'} onClick={() => setCollapsed(v => !v)}>{collapsed ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button></div></header>
        {!collapsed && <div className="log-scroll" ref={scroll} onScroll={() => { const el = scroll.current; if (el)
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}><ol className="log-lines">{visible.map(op => <li key={op.id} className={'log-row ' + category(op).toLowerCase()}><time dateTime={op.completedAt}>{op.completedAt ? new Date(op.completedAt).toLocaleTimeString('zh-CN', { hour12: false }) : '—'}</time><span className={'log-level ' + category(op).toLowerCase()}>{category(op)}</span><button title={'查看完整输出 · ' + op.evidence} onClick={() => onInspect(op)}><span>{op.title.replace(/^模拟/, '')}</span><small>{stages.find(stage => stage.id === stageId(op.stage))?.label}</small><ArrowUpRight size={12}/></button></li>)}</ol>{!visible.length && <p className="log-empty">{query || level !== 'ALL' ? '没有匹配的记录' : '等待任务事件…'}</p>}</div>}
    </section>;
}
