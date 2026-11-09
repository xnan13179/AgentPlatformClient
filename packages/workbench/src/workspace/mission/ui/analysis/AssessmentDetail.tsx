import { AlertTriangle, FileSearch, ShieldCheck } from 'lucide-react';
import type { Assessment } from '../../../../../../contracts/src/mission/assessment';
import HealthCheckList from './HealthCheckList';

export default function AssessmentDetail({assessment}: {assessment: Assessment}) {
    const severities = {high:'高风险', medium:'中风险', low:'低风险'};
    return <><div className="assessment-title"><div><span className="section-kicker">选中资产</span><h3>{assessment.asset}</h3><small>{assessment.ip}</small></div><span className={'severity-badge ' + assessment.severity}>{assessment.severity === 'unknown' ? '未评级' : assessment.coverage && !assessment.findings.length ? '未评级' : severities[assessment.severity]}</span></div><p className="assessment-summary">{assessment.summary}</p>{assessment.checks && <HealthCheckList checks={assessment.checks}/>}{assessment.findings.length > 0 && <div className="finding-list-heading"><AlertTriangle size={16}/><h4>风险线索</h4><span>{assessment.findings.length}</span></div>}{assessment.findings.map(finding => <section className={'finding-card ' + finding.severity} key={finding.id}><div className="finding-heading"><AlertTriangle size={16}/><h4>{finding.title}</h4></div><div className="finding-tags"><span>{finding.category}</span><span>{finding.status}</span><span>候选项</span></div><p>{finding.description}</p><div className="finding-recommendation"><ShieldCheck size={15}/><div><b>修复与复核建议</b><p>{finding.recommendation}</p></div></div><footer><FileSearch size={12}/>依据已保存的探测记录，结论待复核</footer></section>)}</>;
}
