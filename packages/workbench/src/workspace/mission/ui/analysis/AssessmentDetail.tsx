import { useState } from 'react';
import { AlertTriangle, Copy, FileSearch, ShieldCheck } from 'lucide-react';
import type { Assessment, Finding } from '../../../../../../contracts/src/mission/assessment';
import HealthCheckList from './HealthCheckList';
import { isExposure } from './IssueSummary';

function ServiceTag({ service }: { service: string }) {
    const endpoint = /^(?:TCP|UDP)\/\d+/.exec(service)?.[0];
    const description = endpoint ? service.slice(endpoint.length).replace(/^\s*[·:：-]?\s*/, '') : service;
    return <span className="asset-service" title={service}>{endpoint && <strong>{endpoint}</strong>}{description && <span>{description}</span>}</span>;
}

function IssueCard({ finding }: { finding: Finding }) {
    const [copyStatus, setCopyStatus] = useState('');
    const exposure = isExposure(finding);
    const confirmed = !exposure && finding.confidence === 'confirmed' && !!finding.evidenceSummary?.trim() && !!finding.evidence;
    const state = exposure ? '暴露面线索' : confirmed ? finding.kind === 'vulnerability' ? '检测命中' : '实测确认' : '需复核';
    const facts = finding.evidenceSummary?.trim() || finding.description;
    const steps = finding.remediation?.steps.filter(step => typeof step === 'string' && step.trim()) || [];
    const verification = finding.remediation?.verification.filter(step => typeof step === 'string' && step.trim()) || [];
    const references = (finding.remediation?.references || []).flatMap(reference => {
        try {
            const url = new URL(reference.url);
            return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
                ? [{ title: reference.title || url.hostname, url: url.href }] : [];
        } catch { return []; }
    });
    async function copyReference(url: string) {
        try { await navigator.clipboard.writeText(url); setCopyStatus('链接已复制'); }
        catch { setCopyStatus('可手动复制：' + url); }
    }
    return <section className={'finding-card ' + finding.severity}>
        <div className="finding-heading"><AlertTriangle size={16}/><h4>{finding.title}</h4></div>
        <div className="finding-tags"><span>{finding.category}</span><span className={confirmed ? 'finding-confirmed' : ''}>{state}</span>
            {finding.port && <span>TCP/{finding.port}</span>}{finding.cves?.map(cve => <span key={cve}>{cve}</span>)}
        </div>
        <div className="finding-observation"><b>检测事实</b><p>{facts}</p></div>
        {finding.impact && <div className="finding-impact"><b>可能影响</b><p>{finding.impact}</p></div>}
        <div className="finding-recommendation"><ShieldCheck size={15}/><div><b>修复措施</b>
            {steps.length ? <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol> : <p>{finding.recommendation}</p>}
            {verification.length > 0 && <><b className="finding-verification-title">验证修复</b><ul>{verification.map((step, index) => <li key={index}>{step}</li>)}</ul></>}
        </div></div>
        <footer><FileSearch size={12}/>{finding.detector === 'web_audit' ? 'Web 配置与脚本检查'
            : finding.detector === 'service_audit' ? '数据库与中间件访问控制审计'
            : finding.detector === 'app_exposure_audit' ? '应用与控制台暴露专项核查'
            : finding.detector === 'dir_audit' ? 'Web 敏感目录与接口发现'
            : finding.detector === 'domain_intel' ? '域名 DNS/CDN 与邮件安全情报'
            : finding.detector === 'js_audit' ? '前端 JS 敏感特征审计'
            : finding.detector === 'service_auth_audit' ? '16 协议认证姿态审计'
            : finding.detector === 'web_posture_audit' ? 'Web 输出编码与姿态检查'
            : finding.detector?.startsWith('nmap_') ? 'Nmap 协议检查'
            : finding.detector?.startsWith('nuclei') ? 'Nuclei 专项规则' : '实际探测记录'}</footer>
        <details className="finding-evidence"><summary>检测依据与参考</summary>
            {finding.evidenceSummary && finding.description !== facts && <p>{finding.description}</p>}<dl>
            <dt>记录</dt><dd>{finding.evidence}</dd>
            <dt>判定</dt><dd>{finding.status}</dd>
            {finding.templateId && <><dt>规则</dt><dd>{finding.templateId} · v{finding.templateVersion}</dd></>}
            {finding.templateSha256 && <><dt>规则指纹</dt><dd>{finding.templateSha256}</dd></>}
        </dl>{references.length > 0 && <div className="finding-references">{references.map(reference => <button type="button" key={reference.url} title={reference.url} aria-label={'复制参考链接：' + reference.title} onClick={() => { void copyReference(reference.url); }}><Copy size={12}/>{reference.title}<span>复制链接</span></button>)}
            {copyStatus && <p role="status">{copyStatus}</p>}
        </div>}</details>
    </section>;
}

export default function AssessmentDetail({ assessment }: { assessment: Assessment }) {
    const severities = { critical: '严重问题', high: '高优先级', medium: '中优先级', low: '低优先级', unknown: '未评级' };
    const issues = assessment.findings.filter(item => !isExposure(item));
    const exposures = assessment.findings.filter(isExposure);
    const endpoints = new Map<string, string>();
    for (const service of assessment.services) {
        const key = /^(?:TCP|UDP)\/\d+/.exec(service)?.[0] || service;
        if (service.length > (endpoints.get(key)?.length ?? 0)) endpoints.set(key, service);
    }
    const services = [...endpoints.values()];
    return <>
        <header className="assessment-profile"><div className="assessment-title"><div><span className="section-kicker">资产详情</span><h3>{assessment.asset}</h3>{assessment.asset !== assessment.ip && <small>{assessment.ip}</small>}</div>
            <span className={'severity-badge ' + assessment.severity}>{issues.length ? severities[assessment.severity] : exposures.length ? '需复核' : '未评级'}</span></div>
        {assessment.identity && <p className="asset-identity-summary">{assessment.identity.summary.replace('未知设备', '电脑主机')}</p>}
        {services.length > 0 && <div className="asset-services" aria-label="已发现服务"><div className="asset-service-list">{services.slice(0, 6).map(service => <ServiceTag key={service} service={service}/>)}</div>
            {services.length > 6 && <details className="asset-more-services"><summary>其余 {services.length - 6} 个服务</summary><div className="asset-service-list">{services.slice(6).map(service => <ServiceTag key={service} service={service}/>)}</div></details>}</div>}
        </header>
        {exposures.length > 0 && <div className="finding-list-heading"><AlertTriangle size={16}/><h4>端口分析</h4><span>{exposures.length}</span></div>}
        {exposures.map(finding => <IssueCard key={finding.id} finding={finding}/>)}
        <div className="finding-list-heading"><ShieldCheck size={16}/><h4>问题与漏洞分析</h4>{issues.length > 0 && <span>{issues.length}</span>}</div>
        {issues.map(finding => <IssueCard key={finding.id} finding={finding}/>)}
        {!issues.length && <p className="assessment-empty-result">{assessment.checks?.some(check => check.status === 'unknown') ? '部分检查未取得结果' : assessment.checks?.length ? '本轮未检出具体问题' : '暂无专项检测结果'}</p>}
        {assessment.checks && <HealthCheckList checks={assessment.checks}/>}
    </>;
}
