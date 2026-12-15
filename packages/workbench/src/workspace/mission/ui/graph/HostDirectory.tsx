import { ArrowLeft, ChevronLeft, ChevronRight, Search } from 'lucide-react';

export default function PageStrip({ page, pages, total, query, onQuery, onPage, groups = [], current = '', onGroup, onAll }: {
    page: number;
    pages: number;
    total: number;
    query: string;
    onQuery: (value: string) => void;
    onPage: (value: number) => void;
    groups?: { id: string; label: string }[];
    current?: string;
    onGroup?: (id: string) => void;
    onAll?: () => void;
}) {
    const choices = groups.length > 1 && groups.length <= 4 ? groups : [];
    return <section className="page-strip" aria-label="主机翻页">
        {onAll && <button type="button" className="page-strip-switch page-strip-back" aria-label="返回上一级分组" title="返回上一级" onClick={onAll}><ArrowLeft size={16}/><span>返回上一级</span></button>}
        {choices.map(item => <button key={item.id} type="button" className="page-strip-switch" aria-pressed={item.id === current} onClick={() => onGroup?.(item.id)}>{item.label}</button>)}
        {pages > 1 && <button type="button" aria-label="上一页资产" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={16}/></button>}
        {pages > 1 && <strong>第 {page + 1} / {pages} 页</strong>}
        <span>{total} 项</span>
        {pages > 1 && <button type="button" aria-label="下一页资产" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}><ChevronRight size={16}/></button>}
        <label><Search size={13}/><input aria-label="搜索拓扑资产" placeholder="搜索" value={query} onChange={event => onQuery(event.target.value)}/></label>
    </section>;
}
