import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck, Fingerprint, Sparkles, Maximize2, Minimize2, ChevronRight } from 'lucide-react';
import { projectGraph } from '../../../../../../domain/mission.mjs';
import IssueSummary from './IssueSummary';
import HealthOverview from './HealthOverview';
import AssessmentDetail from './AssessmentDetail';
import AgentInsight from './AgentInsight';
import { InvestigationDetails } from '../investigation';
import type { Operation, MissionNode } from '../../model/types';

type Filter = 'all' | 'priority' | 'issues' | 'affected';
const severityRank = { unknown: 0, low: 1, medium: 2, high: 3, critical: 4 };
const priority = (severity: string) => severity === 'critical' || severity === 'high';

export default function Analysis({ operations, expanded = false, onExpand }: {
    operations: Operation[];
    expanded?: boolean;
    onExpand: () => void;
}) {
    const nodes = new Map<string, MissionNode>((projectGraph(operations, operations.length - 1).nodes as MissionNode[]).map(node => [node.id, node]));
    const assessments = [...new Map(operations.flatMap(op => op.assessment ? [[op.assessment.nodeId, op.assessment] as const] : [])).values()].map(assessment => {
        const node = nodes.get(assessment.nodeId);
        const severity = assessment.findings.reduce((level, finding) => severityRank[finding.severity] > severityRank[level] ? finding.severity : level, assessment.severity);
        return { ...assessment, severity, asset: node?.name ?? assessment.asset, identity: node?.identity ?? assessment.identity };
    });
    const investigation = [...operations].reverse().find(op => op.investigation)?.investigation;
    const insight = [...operations].reverse().find(op => op.title === 'AI 证据解读')?.output;
    const [tab, setTab] = useState<'health' | 'overall' | 'trace'>('health');
    const [selected, setSelected] = useState(''), [filter, setFilter] = useState<Filter>('all');
    useEffect(() => { if (investigation) setTab('trace'); }, [!!investigation]);
    const filtered = assessments.filter(item => filter === 'all' || (filter === 'priority' ? item.findings.some(f => priority(f.severity)) : item.findings.length > 0));
    const chosen = filtered.find(item => item.nodeId === selected) ?? filtered.find(item => item.findings.some(f => priority(f.severity))) ?? filtered[0];
    const detail = useRef<HTMLElement>(null), navigation = useRef<HTMLElement>(null);
    useEffect(() => { if (detail.current) detail.current.scrollTop = 0; }, [chosen?.nodeId, tab, filter]);
    useEffect(() => { if (navigation.current) navigation.current.scrollTop = 0; }, [filter]);
    const findings = assessments.flatMap(item => item.findings);
    const metrics: { id: Filter; label: string; value: number; kind: string }[] = [
        { id: 'priority', label: '优先处理', value: findings.filter(f => priority(f.severity)).length, kind: 'high' },
        { id: 'issues', label: '发现问题', value: findings.length, kind: 'medium' },
        { id: 'affected', label: '涉及资产', value: assessments.filter(item => item.findings.length > 0).length, kind: 'candidate' },
    ];
    const showAll = () => setFilter('all');
    return <section className={'analysis-panel ' + (expanded ? 'analysis-expanded' : '')} aria-label="安全分析结果">
        <header className="analysis-header"><div><ShieldCheck size={20}/><h2>安全分析</h2></div><button aria-label={expanded ? '还原分析' : '扩大分析'} onClick={onExpand}>{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button></header>
        <div className="analysis-tabs">
            <button aria-pressed={tab === 'health'} onClick={() => setTab('health')}><ShieldAlert size={15}/>体检分析</button>
            <button aria-pressed={tab === 'overall'} onClick={() => setTab('overall')}><Sparkles size={15}/>整体分析</button>
            <button aria-pressed={tab === 'trace'} onClick={() => setTab('trace')}><Fingerprint size={15}/>溯源与归因</button>
        </div>
        <div className={'analysis-scroll ' + (tab === 'health' && assessments.length ? 'analysis-health-scroll' : '') + (tab === 'overall' ? ' analysis-overall-scroll' : '')}>
            {tab === 'health' && (assessments.length ? <>
                <div className="analysis-summary" aria-label="任务数据总览"><HealthOverview assessments={assessments} onShowAll={showAll}/>
                    <div className="risk-metrics">{metrics.map(metric => <button key={metric.id} className={'metric-' + metric.kind} aria-pressed={filter === metric.id} aria-label={metric.label + '，筛选资产'} onClick={() => setFilter(filter === metric.id ? 'all' : metric.id)}><strong>{metric.value}</strong><span>{metric.label}</span></button>)}</div>
                </div>
                <div className="assessment-grid">
                    <nav ref={navigation} className="asset-assessments" aria-label="分析资产"><span className="section-kicker">{filter === 'all' ? '评估资产' : metrics.find(item => item.id === filter)?.label}<b>{filtered.length}</b></span>
                        {filter !== 'all' && <button className="clear-asset-filter" onClick={showAll}>显示全部资产</button>}
                        {filtered.map(item => <button key={item.nodeId} aria-pressed={chosen?.nodeId === item.nodeId} onClick={() => setSelected(item.nodeId)}><i className={'severity-dot ' + item.severity}/><span>{item.asset}{item.asset !== item.ip && <small>{item.ip}</small>}</span><ChevronRight size={13}/></button>)}
                    </nav>
                    {chosen ? <article ref={detail} className="assessment-detail" aria-label="选中主机分析"><AssessmentDetail assessment={chosen}/></article>
                        : <div className="analysis-empty"><p>此分类暂无资产</p></div>}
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
