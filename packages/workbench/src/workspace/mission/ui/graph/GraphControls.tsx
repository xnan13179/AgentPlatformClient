import { useState } from 'react';
import useOutsideDismiss from '../shared/useOutsideDismiss';
import { Search, ChevronLeft, ChevronRight, ArrowLeft, Focus, Layers } from 'lucide-react';
export default function GraphControls({ summary, query, onQuery, group, onBack, grouped, page, pages, total, onPage, focus, onFocus, selected }: {
    summary: string;
    query: string;
    onQuery: (v: string) => void;
    group: string;
    onBack: () => void;
    grouped: boolean;
    page: number;
    pages: number;
    total: number;
    onPage: (v: number) => void;
    focus: boolean;
    onFocus: () => void;
    selected: boolean;
}) {
    const [open,setOpen]=useState(false);
    const ref=useOutsideDismiss(open,()=>setOpen(false));
    return <section ref={ref} className="graph-explorer">
    <button className="graph-tools-trigger" aria-label="拓扑筛选与搜索" aria-expanded={open} title={summary+'；采集视点不计入资源数。缓存与名称未证明当前在线。'} onClick={()=>setOpen(value=>!value)}><Search size={15}/><span>{query?'筛选中':summary}</span></button>
    {open&&<div className="graph-tools-popover"><label><Search size={13}/><input aria-label="搜索拓扑资产" placeholder="搜索名称 / IP" value={query} onChange={e => onQuery(e.target.value)}/></label>{group && <button aria-label="返回分组总览" onClick={onBack}><ArrowLeft size={12}/>总览</button>}{grouped && <span title={group || '按网段与设备类型聚合'}><Layers size={12}/>{group ? '分组内' : '分组总览'} · {total} 资产</span>}{pages > 1 && <div><button aria-label="上一页资产" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={12}/></button><small>{page + 1}/{pages}</small><button aria-label="下一页资产" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}><ChevronRight size={12}/></button></div>}<button aria-label="只看选中节点连接" aria-pressed={focus} disabled={!selected} onClick={onFocus}><Focus size={12}/>{focus ? '关联连接' : '全部连接'}</button></div>}</section>;
}
