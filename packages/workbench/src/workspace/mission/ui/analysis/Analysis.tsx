import { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck, Fingerprint, Sparkles, Maximize2, Minimize2, ChevronRight, Search, X, SlidersHorizontal } from 'lucide-react';
import { projectGraph } from '../../../../../../domain/mission.mjs';
import IssueSummary from './IssueSummary';
import HealthOverview from './HealthOverview';
import AssessmentDetail from './AssessmentDetail';
import AgentInsight from './AgentInsight';
import { InvestigationDetails } from '../investigation';
import type { Assessment, Operation, MissionNode } from '../../model/types';

type Filter = 'all' | 'priority' | 'issues' | 'affected';
const severityRank = { unknown: 0, low: 1, medium: 2, high: 3, critical: 4 };
const priority = (severity: string) => severity === 'critical' || severity === 'high';
const categoryOf = (item: Assessment) => item.identity?.category || item.identity?.deviceType || '电脑主机';
function matchesStatus(item: Assessment, status: string) {
    if (!status) return true;
    const checks = item.checks ?? [];
    if (status === 'review') return item.findings.length > 0 || checks.some(check => check.status === 'review');
    if (status === 'unknown') return !checks.length || checks.some(check => check.status === 'unknown');
    return checks.length > 0 && !item.findings.length && checks.every(check => check.status === 'pass');
}

export default function Analysis({ operations, expanded = false, onExpand }: {
    operations: Operation[];
    expanded?: boolean;
    onExpand: () => void;
}) {
    const assessments = useMemo(() => {
        const nodes = new Map<string, MissionNode>((projectGraph(operations, operations.length - 1).nodes as MissionNode[]).map(node => [node.id, node]));
        return [...new Map(operations.flatMap(op => op.assessment ? [[op.assessment.nodeId, op.assessment] as const] : [])).values()].map(assessment => {
            const node = nodes.get(assessment.nodeId);
            const severity = assessment.findings.reduce((level, finding) => severityRank[finding.severity] > severityRank[level] ? finding.severity : level, assessment.severity);
            return { ...assessment, severity, asset: node?.name ?? assessment.asset, identity: node?.identity ?? assessment.identity };
        });
    }, [operations]);
    const { investigation, insight } = useMemo(() => {
        let investigation: Operation['investigation'], insight: string | undefined;
        for (let index = operations.length - 1; index >= 0; index--) {
            const operation = operations[index];
            investigation ??= operation.investigation;
            if (insight === undefined && operation.title === 'AI 证据解读') insight = operation.output;
            if (investigation && insight !== undefined) break;
        }
        return { investigation, insight };
    }, [operations]);
    const [tab, setTab] = useState<'health' | 'overall' | 'trace'>('health');
    const [selected, setSelected] = useState(''), [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState(''), [category, setCategory] = useState(''), [status, setStatus] = useState(''), [severity, setSeverity] = useState(''), [port, setPort] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    useEffect(() => { if (investigation) setTab('trace'); }, [!!investigation]);
    const categories = useMemo(() => [...new Set(assessments.map(categoryOf))].sort((a, b) => a.localeCompare(b, 'zh-CN')), [assessments]);
    const ports = useMemo(() => [...new Set(assessments.flatMap(item => item.services.flatMap(service => {
        const match = /^(TCP|UDP)\/(\d+)/.exec(service);
        return match ? [match[0]] : [];
    })))].sort((a, b) => Number(a.split('/')[1]) - Number(b.split('/')[1])), [assessments]);
    const searchEntries = useMemo(() => assessments.map(item => ({ item, category: categoryOf(item),
        text: [item.asset, item.ip, categoryOf(item), item.identity?.summary, ...item.services,
            ...item.findings.flatMap(finding => [finding.title, finding.category, finding.description, ...(finding.cves ?? [])])]
            .filter(Boolean).join('\n').toLocaleLowerCase() })), [assessments]);
    const search = query.trim().toLocaleLowerCase();
    const filtered = useMemo(() => searchEntries.filter(({ item, category: itemCategory, text }) => {
        if (filter !== 'all' && !(filter === 'priority' ? item.findings.some(f => priority(f.severity)) : item.findings.length > 0)) return false;
        if (category && itemCategory !== category || !matchesStatus(item, status)) return false;
        if (severity && !item.findings.some(finding => finding.severity === severity)) return false;
        if (port && !item.services.some(service => service === port || service.startsWith(port + ' · '))) return false;
        return !search || text.includes(search);
    }).map(entry => entry.item), [searchEntries, filter, category, status, severity, port, search]);
    const chosen = filtered.find(item => item.nodeId === selected) ?? filtered.find(item => item.findings.some(f => priority(f.severity))) ?? filtered[0];
    const detail = useRef<HTMLElement>(null), navigation = useRef<HTMLElement>(null);
    useEffect(() => { if (detail.current) detail.current.scrollTop = 0; }, [chosen?.nodeId, tab, filter]);
    useEffect(() => { if (navigation.current) navigation.current.scrollTop = 0; }, [filter, query, category, status, severity, port]);
    const metrics = useMemo<{ id: Filter; label: string; value: number; kind: string }[]>(() => [
        { id: 'priority', label: '优先处理', value: assessments.reduce((count, item) => count + item.findings.filter(f => priority(f.severity)).length, 0), kind: 'high' },
        { id: 'issues', label: '发现问题', value: assessments.reduce((count, item) => count + item.findings.length, 0), kind: 'medium' },
        { id: 'affected', label: '涉及资产', value: assessments.filter(item => item.findings.length > 0).length, kind: 'candidate' },
    ], [assessments]);
    const activeFilters = !!(query || category || status || severity || port || filter !== 'all');
    const showAll = () => { setFilter('all'); setQuery(''); setCategory(''); setStatus(''); setSeverity(''); setPort(''); };
    return <section className={'analysis-panel ' + (expanded ? 'analysis-expanded' : '')} aria-label="安全分析结果">
        <header className="analysis-header"><div><ShieldCheck size={20}/><h2>安全分析</h2></div>
        <div className="analysis-tabs">
            <button aria-pressed={tab === 'health'} onClick={() => setTab('health')}><ShieldAlert size={15}/>体检分析</button>
            <button aria-pressed={tab === 'overall'} onClick={() => setTab('overall')}><Sparkles size={15}/>整体分析</button>
            <button aria-pressed={tab === 'trace'} onClick={() => setTab('trace')}><Fingerprint size={15}/>溯源与归因</button>
        </div>
        <button className="analysis-expand" aria-label={expanded ? '还原分析' : '扩大分析'} title={expanded ? '还原分析' : '扩大分析'} onClick={onExpand}>{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button></header>
        <div className={'analysis-scroll ' + (tab === 'health' && assessments.length ? 'analysis-health-scroll' : '') + (tab === 'overall' ? ' analysis-overall-scroll' : '')}>
            {tab === 'health' && (assessments.length ? <>
                <div className="analysis-summary" aria-label="任务数据总览"><HealthOverview assessments={assessments} onShowAll={showAll}/>
                    <div className="risk-metrics">{metrics.map(metric => <button key={metric.id} className={'metric-' + metric.kind} aria-pressed={filter === metric.id} aria-label={metric.label + '，筛选资产'} onClick={() => setFilter(filter === metric.id ? 'all' : metric.id)}><strong>{metric.value}</strong><span>{metric.label}</span></button>)}</div>
                </div>
                <div className={'analysis-filters' + (showFilters ? ' filters-open' : '')} aria-label="筛选分析资产">
                    <label className="analysis-search"><Search size={15}/><input aria-label="搜索分析资产" placeholder="搜索名称、IP、服务或问题" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" aria-label="清空资产搜索" onClick={() => setQuery('')}><X size={13}/></button>}</label>
                    <button className="analysis-filter-toggle" aria-label="展开资产筛选" aria-expanded={showFilters} onClick={() => setShowFilters(value => !value)}><SlidersHorizontal size={14}/>{[category, status, severity, port].filter(Boolean).length || ''}</button>
                    <select aria-label="资产分类" value={category} onChange={event => setCategory(event.target.value)}><option value="">全部分类</option>{categories.map(value => <option key={value}>{value}</option>)}</select>
                    <select aria-label="检查状态" value={status} onChange={event => setStatus(event.target.value)}><option value="">全部状态</option><option value="review">需复核</option><option value="unknown">检查不完整</option><option value="pass">检查项均通过</option></select>
                    <select aria-label="问题级别" value={severity} onChange={event => setSeverity(event.target.value)}><option value="">全部级别</option><option value="critical">严重</option><option value="high">高优先级</option><option value="medium">中优先级</option><option value="low">低优先级</option></select>
                    <select aria-label="服务端口" value={port} onChange={event => setPort(event.target.value)}><option value="">全部端口</option>{ports.map(value => <option key={value}>{value}</option>)}</select>
                    <button className="analysis-reset" disabled={!activeFilters} onClick={showAll}>重置</button>
                </div>
                <div className="assessment-grid">
                    <nav ref={navigation} className="asset-assessments" aria-label="分析资产"><span className="section-kicker">{filter === 'all' ? '评估资产' : metrics.find(item => item.id === filter)?.label}<b>{filtered.length} / {assessments.length}</b></span>
                        {filtered.map(item => <button key={item.nodeId} aria-pressed={chosen?.nodeId === item.nodeId} onClick={() => setSelected(item.nodeId)}><i className={'severity-dot ' + item.severity}/><span>{item.asset}<small>{item.asset !== item.ip ? item.ip + ' · ' : ''}{categoryOf(item)}</small></span><span className="asset-issue-count" title="问题及暴露面记录">{item.findings.length || '–'}</span><ChevronRight size={13}/></button>)}
                        {!filtered.length && <p className="asset-filter-empty">没有匹配资产</p>}
                    </nav>
                    {chosen ? <article ref={detail} className="assessment-detail" aria-label="选中主机分析"><AssessmentDetail assessment={chosen}/></article>
                        : <div className="analysis-empty"><Search size={28}/><p>没有匹配的资产</p><button onClick={showAll}>清除筛选</button></div>}
                </div>
            </> : <div className="analysis-empty"><ShieldAlert size={36}/><h3>等待体检结果</h3></div>)}
            {tab === 'overall' && <>
                {insight ? <AgentInsight text={insight} expanded/> : <div className="analysis-empty"><Sparkles size={36}/><h3>暂无整体分析</h3></div>}
                <IssueSummary assessments={assessments} onSelect={id => { setSelected(id); showAll(); setTab('health'); }}/>
            </>}
            {tab === 'trace' && <InvestigationDetails value={investigation} embedded compact={!expanded}/>}
        </div>
    </section>;
}
