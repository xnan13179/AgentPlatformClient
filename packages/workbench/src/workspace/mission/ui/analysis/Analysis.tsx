import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, ShieldCheck, Fingerprint, Maximize2, Minimize2, ChevronRight } from 'lucide-react';
import HealthOverview from './HealthOverview';
import AssessmentDetail from './AssessmentDetail';
import AgentInsight from './AgentInsight';
import { InvestigationDetails } from '../investigation';
import type { Operation } from '../../model/types';
export default function Analysis({ operations, expanded = false, onExpand }: {
    operations: Operation[];
    expanded?: boolean;
    onExpand: () => void;
}) {
    const assessments = operations.flatMap(op => op.assessment ? [{ ...op.assessment, operationId: op.id }] : []);
    const investigation = [...operations].reverse().find(op => op.investigation)?.investigation;
    const insight = [...operations].reverse().find(op => op.title === 'AI 证据解读')?.output;
    const [tab, setTab] = useState<'health' | 'trace'>('health'), [selected, setSelected] = useState('');
    useEffect(() => { if (investigation)
        setTab('trace'); }, [!!investigation]);
    const chosen = assessments.find(item => item.nodeId === selected) ?? assessments.find(item => item.severity === 'high') ?? assessments[0];
    const detail = useRef<HTMLElement>(null);
    useEffect(() => { if (detail.current) detail.current.scrollTop = 0; }, [chosen?.nodeId, tab]);
    const findings = assessments.flatMap(item => item.findings);
    const metrics = [['高危候选', findings.filter(f => f.severity === 'high' && !f.verified).length, 'high'], ['中危候选', findings.filter(f => f.severity === 'medium' && !f.verified).length, 'medium'], ['待验证线索', findings.filter(f => !f.verified).length, 'candidate']];
    return <section className={'analysis-panel ' + (expanded ? 'analysis-expanded' : '')} aria-label="安全分析结果">
        <header className="analysis-header"><div><ShieldCheck size={20}/><div><h2>安全分析</h2><small>主机体检 · 攻击链 · 证据归因</small></div></div><button aria-label={expanded ? '还原分析' : '扩大分析'} onClick={onExpand}>{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button></header>
        <div className="analysis-tabs"><button aria-pressed={tab === 'health'} onClick={() => setTab('health')}><ShieldAlert size={15}/>体检分析</button><button aria-pressed={tab === 'trace'} onClick={() => setTab('trace')}><Fingerprint size={15}/>溯源与归因</button></div>
        <div className={'analysis-scroll ' + (tab === 'health' && assessments.length ? 'analysis-health-scroll' : '')}>
            <details className="analysis-source"><summary>证据与来源</summary><p>{investigation?.source ?? chosen?.source ?? '尚无执行结果'} · 风险及归因结论待复核</p></details>
            {tab === 'health' && (assessments.length ? <>
                <div className="analysis-summary" aria-label="任务数据总览"><HealthOverview assessments={assessments}/><div className="risk-metrics">{metrics.map(([label, value, kind]) => <div key={label} className={'metric-' + kind}><strong>{value}</strong><span>{label}</span></div>)}</div></div>
                <div className="assessment-grid"><nav className="asset-assessments" aria-label="分析资产"><span className="section-kicker">评估资产 <b>{assessments.length}</b></span>{assessments.map(item => <button key={item.nodeId} aria-pressed={chosen?.nodeId === item.nodeId} onClick={() => setSelected(item.nodeId)}><i className={'severity-dot ' + item.severity}/><span>{item.asset}{item.asset !== item.ip && <small>{item.ip}</small>}</span><ChevronRight size={13}/></button>)}</nav>{chosen && <article ref={detail} className="assessment-detail" aria-label="选中主机分析"><AssessmentDetail assessment={chosen}/>
                {insight && <AgentInsight text={insight} expanded={expanded}/>}
                </article>}</div>
            </> : <div className="analysis-empty"><ShieldAlert size={36}/><h3>等待体检结果</h3><p>Agent 完成资产采集后，这里会汇总检查覆盖、风险线索与复核建议。</p></div>)}
        {tab === 'trace' && <InvestigationDetails value={investigation} embedded compact={!expanded}/>}
    </div></section>;
}
