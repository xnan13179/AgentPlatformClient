import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Fingerprint, Maximize2, Minimize2, AlertTriangle, ChevronRight, FileSearch } from 'lucide-react';
import HealthOverview from './HealthOverview';
import HealthCheckList from './HealthCheckList';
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
    const findings = assessments.flatMap(item => item.findings);
    const severities = { high: '高风险', medium: '中风险', low: '低风险' };
    const metrics = [['高危候选', findings.filter(f => f.severity === 'high' && !f.verified).length, 'high'], ['中危候选', findings.filter(f => f.severity === 'medium' && !f.verified).length, 'medium'], ['待验证线索', findings.filter(f => !f.verified).length, 'candidate']];
    return <section className={'analysis-panel ' + (expanded ? 'analysis-expanded' : '')} aria-label="安全分析结果">
        <header className="analysis-header"><div><ShieldCheck size={20}/><div><h2>安全分析</h2><small>主机体检 · 攻击链 · 证据归因</small></div></div><button aria-label={expanded ? '还原分析' : '扩大分析'} onClick={onExpand}>{expanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button></header>
        <div className="analysis-tabs"><button aria-pressed={tab === 'health'} onClick={() => setTab('health')}><ShieldAlert size={15}/>体检分析</button><button aria-pressed={tab === 'trace'} onClick={() => setTab('trace')}><Fingerprint size={15}/>溯源与归因</button></div>
        <div className="analysis-scroll">
            <details className="analysis-source"><summary>证据与来源</summary><p>{investigation?.source ?? chosen?.source ?? '尚无执行结果'} · 风险及归因结论待复核</p></details>
            {tab === 'health' && (assessments.length ? <>
                <HealthOverview assessment={chosen} assetCount={assessments.length}/>
                {insight && <AgentInsight text={insight} expanded={expanded}/>}
                <div className="risk-metrics">{metrics.map(([label, value, kind]) => <div key={label} className={'metric-' + kind}><strong>{value}</strong><span>{label}</span></div>)}</div>
                <div className="assessment-grid"><nav className="asset-assessments" aria-label="分析资产"><span className="section-kicker">评估资产 <b>{assessments.length}</b></span>{assessments.map(item => <button key={item.nodeId} aria-pressed={chosen?.nodeId === item.nodeId} onClick={() => setSelected(item.nodeId)}><i className={'severity-dot ' + item.severity}/><span>{item.asset}<small>{item.ip}</small></span><ChevronRight size={13}/></button>)}</nav>{chosen && <article className="assessment-detail"><div className="assessment-title"><div><span className="section-kicker">选中资产</span><h3>{chosen.asset}</h3><small>{chosen.ip}</small></div><span className={'severity-badge ' + chosen.severity}>{chosen.severity === 'unknown' ? '未评级' : chosen.coverage && !chosen.findings.length ? '未评级' : severities[chosen.severity]}</span></div><p className="assessment-summary">{chosen.summary}</p>{chosen.checks && <HealthCheckList checks={chosen.checks}/>}{chosen.findings.length > 0 && <div className="finding-list-heading"><AlertTriangle size={16}/><h4>风险线索</h4><span>{chosen.findings.length}</span></div>}{chosen.findings.map(finding => <section className={'finding-card ' + finding.severity} key={finding.id}><div className="finding-heading"><AlertTriangle size={16}/><h4>{finding.title}</h4></div><div className="finding-tags"><span>{finding.category}</span><span>{finding.status}</span><span>候选项</span></div><p>{finding.description}</p><div className="finding-recommendation"><ShieldCheck size={15}/><div><b>修复与复核建议</b><p>{finding.recommendation}</p></div></div><footer><FileSearch size={12}/>{finding.evidence}</footer></section>)}</article>}</div>
            </> : <div className="analysis-empty"><ShieldAlert size={36}/><h3>等待体检结果</h3><p>Agent 完成资产采集后，这里会汇总检查覆盖、风险线索与复核建议。</p></div>)}
        {tab === 'trace' && <InvestigationDetails value={investigation} embedded compact={!expanded}/>}
    </div></section>;
}
