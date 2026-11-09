import { AlertTriangle, FileSearch, ShieldCheck } from 'lucide-react';
import type { Assessment, Finding } from '../../../../../../contracts/src/mission/assessment';
import HealthCheckList from './HealthCheckList';
import { isExposure } from './IssueSummary';

function IssueCard({ finding }: { finding: Finding }) {
    return <section className={'finding-card ' + finding.severity}>
        <div className="finding-heading"><AlertTriangle size={16}/><h4>{finding.title}</h4></div>
        <div className="finding-tags"><span>{finding.category}</span><span>{finding.status}</span>
            {finding.port && <span>TCP/{finding.port}</span>}{finding.cves?.map(cve => <span key={cve}>{cve}</span>)}
        </div>
        <p>{finding.description}</p>
        {finding.impact && <div className="finding-impact"><b>可能影响</b><p>{finding.impact}</p></div>}
        <div className="finding-recommendation"><ShieldCheck size={15}/><div><b>处理建议</b><p>{finding.recommendation}</p></div></div>
        <footer><FileSearch size={12}/>{finding.detector?.startsWith('nmap_') ? 'Nmap 协议检查' : finding.detector?.startsWith('nuclei') ? 'Nuclei 专项规则' : '实际探测记录'}</footer>
        <details className="finding-evidence"><summary>检测依据</summary><dl>
            <dt>记录</dt><dd>{finding.evidence}</dd>
            {finding.templateId && <><dt>规则</dt><dd>{finding.templateId} · v{finding.templateVersion}</dd></>}
            {finding.templateSha256 && <><dt>规则指纹</dt><dd>{finding.templateSha256}</dd></>}
        </dl></details>
    </section>;
}

export default function AssessmentDetail({ assessment }: { assessment: Assessment }) {
    const severities = { critical: '严重问题', high: '高优先级', medium: '中优先级', low: '低优先级', unknown: '未评级' };
    const issues = assessment.findings.filter(item => !isExposure(item));
    const exposures = assessment.findings.filter(isExposure);
    return <>
        <div className="assessment-title"><div><span className="section-kicker">选中资产</span><h3>{assessment.asset}</h3>{assessment.asset !== assessment.ip && <small>{assessment.ip}</small>}</div>
            <span className={'severity-badge ' + assessment.severity}>{issues.length ? severities[assessment.severity] : exposures.length ? '需复核' : '未评级'}</span></div>
        {assessment.identity && <p className="asset-identity-summary">{assessment.identity.summary.replace('未知设备', '电脑主机')}</p>}
        {assessment.services.length > 0 && <div className="asset-service-list" aria-label="已发现服务">{assessment.services.map(service => <span key={service}>{service}</span>)}</div>}
        {exposures.length > 0 && <div className="finding-list-heading"><AlertTriangle size={16}/><h4>端口分析</h4><span>{exposures.length}</span></div>}
        {exposures.map(finding => <IssueCard key={finding.id} finding={finding}/>)}
        <div className="finding-list-heading"><ShieldCheck size={16}/><h4>问题与漏洞分析</h4>{issues.length > 0 && <span>{issues.length}</span>}</div>
        {issues.map(finding => <IssueCard key={finding.id} finding={finding}/>)}
        {!issues.length && <p className="assessment-empty-result">{assessment.checks?.some(check => check.status === 'unknown') ? '部分检查未取得结果' : assessment.checks?.length ? '本轮未检出具体问题' : '暂无专项检测结果'}</p>}
        {assessment.checks && <HealthCheckList checks={assessment.checks}/>}
    </>;
}
