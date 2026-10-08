import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import type { Operation } from '../model/types';
export default function Logs({ operations, onInspect }: { operations: Operation[]; onInspect: (op: Operation) => void }) {
    const scroll = useRef<HTMLDivElement>(null), follow = useRef(true), drag = useRef<{y:number;height:number} | null>(null);
    const [height, setHeight] = useState(112), [level, setLevel] = useState('ALL'), [collapsed, setCollapsed] = useState(false);
    const maxHeight = Math.min(240, innerHeight * .3);
    useEffect(() => { if (follow.current) scroll.current?.scrollTo({top:scroll.current.scrollHeight}); }, [operations.length, collapsed]);
    const visible = operations.filter(op => level === 'ALL' || (op.change.patch?.risk ? 'WARN' : 'INFO') === level);
    return <section className={'mission-logs docked-logs ' + (collapsed ? 'collapsed' : '')} aria-label="操作日志" style={{height:collapsed ? 40 : height}}>
        {!collapsed && <div className="log-resizer" role="separator" aria-label="调整日志高度" aria-orientation="horizontal" aria-valuemin={112} aria-valuemax={Math.round(maxHeight)} aria-valuenow={height} tabIndex={0} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); setHeight(h => Math.max(112, Math.min(maxHeight, h + (e.key === 'ArrowUp' ? 24 : -24)))); } }} onPointerDown={e => { drag.current = {y:e.clientY,height}; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if(drag.current) setHeight(Math.max(112,Math.min(maxHeight,drag.current.height + drag.current.y - e.clientY))); }} onPointerUp={() => {drag.current=null;}} onPointerCancel={() => {drag.current=null;}}/>}
        <header><strong><Terminal size={14}/>运行日志 </strong><div><select aria-label="日志等级" value={level} onChange={e => setLevel(e.target.value)}><option value="ALL">全部等级</option><option value="INFO">INFO</option><option value="WARN">WARN</option></select><span>{visible.length}</span><button aria-label={collapsed ? '展开日志' : '收起日志'} onClick={() => setCollapsed(v => !v)}>{collapsed ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button></div></header>
        {!collapsed && <div className="log-scroll" ref={scroll} onScroll={() => { const el=scroll.current;if(el)follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<40; }}><ol className="log-lines">{visible.map(op => <li key={op.id}><time dateTime={op.completedAt}>{op.completedAt ? new Date(op.completedAt).toLocaleTimeString('zh-CN',{hour12:false}) : '未记录'}</time><span className={'log-level '+(op.change.patch?.risk?'warn':'info')}>{op.change.patch?.risk?'WARN':'INFO'}</span><button title={op.output} onClick={() => onInspect(op)}><span>{op.output}</span></button></li>)}</ol>{!visible.length && <p className="log-empty">等待操作日志…</p>}</div>}
    </section>;
}
