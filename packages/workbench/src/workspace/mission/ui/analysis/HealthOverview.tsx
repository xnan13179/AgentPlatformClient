import { CircleAlert, CircleCheck, CircleHelp, ShieldAlert } from 'lucide-react';
import type { Assessment } from '../../../../../../contracts/src/mission/assessment';

export default function HealthOverview({ assessments }: { assessments: Assessment[] }) {
    const checks = assessments.flatMap(item => item.checks ?? []);
    const counts = { pass: 0, review: 0, unknown: 0 };
    for (const check of checks) counts[check.status]++;
    const status = '资产体检总览';
    const findings = assessments.reduce((total, item) => total + item.findings.length, 0);
    const summary = checks.length ? `记录 ${checks.length} 项检查：通过 ${counts.pass} 项、需复核 ${counts.review} 项、未检查 ${counts.unknown} 项。`
        : `已汇总 ${assessments.length} 个资产的观测结果，记录 ${findings} 项风险候选；未执行的检查不计为通过。`;
    const Icon = !checks.length ? ShieldAlert : counts.review ? CircleAlert : counts.unknown ? CircleHelp : CircleCheck;
    return <section className="analysis-hero" aria-label="体检概况">
        <div className={'analysis-hero-mark ' + (counts.review ? 'needs-review' : counts.unknown ? 'incomplete' : 'clear')}><Icon size={22}/></div>
        <div className="analysis-hero-copy"><h3>{status}</h3><p>{summary}</p></div>
        <div className="analysis-hero-total"><strong>{assessments.length}</strong><span>个资产</span></div>
        {checks.length > 0 && <div className="check-coverage" aria-label={`通过 ${counts.pass} 项，需复核 ${counts.review} 项，未检查 ${counts.unknown} 项`}>
            <div className="coverage-track"><i className="coverage-pass" style={{ width: `${counts.pass / checks.length * 100}%` }}/><i className="coverage-review" style={{ width: `${counts.review / checks.length * 100}%` }}/><i className="coverage-unknown" style={{ width: `${counts.unknown / checks.length * 100}%` }}/></div>
            <div className="coverage-legend"><span><i className="coverage-pass"/>通过 {counts.pass}</span><span><i className="coverage-review"/>复核 {counts.review}</span><span><i className="coverage-unknown"/>未知 {counts.unknown}</span></div>
        </div>}
    </section>;
}
