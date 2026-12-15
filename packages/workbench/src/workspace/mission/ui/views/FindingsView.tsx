import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Crosshair, Download, FileCode2, FileText, Search, ShieldCheck } from 'lucide-react';
import type { Session } from '../../model/types';
import { collectSessionAssets, collectSessionFindings, exportHtmlReport, exportJsonReport, exportMarkdownReport } from './reportExport';

const SEV_LABEL: Record<string, string> = {
    critical: '严重', high: '高危', medium: '中危', low: '低危', unknown: '待复核',
};

export default function FindingsView({
    session,
    onLocateAsset,
}: {
    session: Session;
    onLocateAsset: (nodeId: string) => void;
}) {
    const [severity, setSeverity] = useState<'all' | 'high' | 'medium' | 'low'>('all');
    const [query, setQuery] = useState('');
    const [expandedId, setExpandedId] = useState('');

    const assets = useMemo(() => collectSessionAssets(session), [session]);
    const findings = useMemo(() => collectSessionFindings(session), [session]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return findings.filter(f => {
            if (severity === 'high' && f.severity !== 'high' && f.severity !== 'critical') return false;
            if (severity === 'medium' && f.severity !== 'medium') return false;
            if (severity === 'low' && f.severity !== 'low') return false;
            if (needle) {
                const text = `${f.title} ${f.assetIp} ${f.category || ''} ${f.detector || ''} ${f.description}`.toLowerCase();
                if (!text.includes(needle)) return false;
            }
            return true;
        });
    }, [findings, severity, query]);

    return <div className="view-scroll">
        <div className="view-container">
            <section className="view-card">
                <div className="view-toolbar">
                    <div className="seg-group" role="tablist" aria-label="严重度筛选">
                        <button type="button" role="tab" aria-selected={severity === 'all'} onClick={() => setSeverity('all')}>全部 ({findings.length})</button>
                        <button type="button" role="tab" aria-selected={severity === 'high'} onClick={() => setSeverity('high')}>高危 ({findings.filter(f => f.severity === 'high' || f.severity === 'critical').length})</button>
                        <button type="button" role="tab" aria-selected={severity === 'medium'} onClick={() => setSeverity('medium')}>中危 ({findings.filter(f => f.severity === 'medium').length})</button>
                        <button type="button" role="tab" aria-selected={severity === 'low'} onClick={() => setSeverity('low')}>低危 ({findings.filter(f => f.severity === 'low').length})</button>
                    </div>
                    <div className="toolbar-right">
                        <div className="view-search">
                            <Search size={13}/>
                            <input type="search" aria-label="搜索问题" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索问题、IP 或类别…"/>
                        </div>
                        <button type="button" className="view-btn primary" disabled={!findings.length && !assets.length} onClick={() => exportHtmlReport(session.title, assets, filtered)}><FileCode2 size={13}/>HTML</button>
                        <button type="button" className="view-btn" disabled={!findings.length && !assets.length} onClick={() => exportMarkdownReport(session.title, assets, filtered)}><FileText size={13}/>MD</button>
                        <button type="button" className="view-btn" disabled={!findings.length && !assets.length} onClick={() => exportJsonReport(session.title, assets, filtered)}><Download size={13}/>JSON</button>
                    </div>
                </div>

                {filtered.length === 0 ? <div className="view-empty compact">
                    <ShieldCheck size={24}/>
                    <strong>{findings.length ? '无匹配问题' : '暂无命中问题'}</strong>
                </div> : <div className="findings-accordion">
                    {filtered.map(item => {
                        const rowKey = `${item.nodeId || ''}:${item.id}`;
                        const open = expandedId === rowKey;
                        return <article key={rowKey} className={'finding-row' + (open ? ' is-open' : '')}>
                            <button type="button" className="finding-row-head" onClick={() => setExpandedId(open ? '' : rowKey)}>
                                <span className={'sev-tag ' + item.severity}>{SEV_LABEL[item.severity] || item.severity}</span>
                                <div className="finding-row-main">
                                    <strong>{item.title}</strong>
                                    <div className="finding-row-meta">
                                        <code className="mono-pill">{item.assetIp}{item.port ? `:${item.port}` : ''}</code>
                                        {item.category && <span className="meta-chip">{item.category}</span>}
                                    </div>
                                </div>
                                {open ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
                            </button>
                            {open && <div className="finding-row-body">
                                <dl className="finding-detail-grid">
                                    <dt>观测事实</dt><dd>{item.description}</dd>
                                    {item.impact && <><dt>潜在影响</dt><dd>{item.impact}</dd></>}
                                    <dt>修复建议</dt>
                                    <dd>{item.remediation?.steps?.length ? <ol>{item.remediation.steps.map((s, i) => <li key={i}>{s}</li>)}</ol> : item.recommendation}</dd>
                                </dl>
                                {item.nodeId && <div className="finding-row-footer">
                                    <button type="button" className="table-action-btn" onClick={() => onLocateAsset(item.nodeId!)}><Crosshair size={12}/>在拓扑中定位</button>
                                </div>}
                            </div>}
                        </article>;
                    })}
                </div>}
            </section>
        </div>
    </div>;
}
