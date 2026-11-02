import { CircleAlert, CircleCheck, CircleHelp, ShieldAlert } from 'lucide-react';
import type { Assessment } from '../../../../../../contracts/src/mission/assessment';

export default function HealthOverview({ assessment, assetCount }: { assessment?: Assessment; assetCount: number }) {
    const checks = assessment?.checks ?? [];
    const counts = { pass: 0, review: 0, unknown: 0 };
    for (const check of checks) counts[check.status]++;
    const status = !checks.length ? '风险线索已汇总' : counts.review ? '需要复核' : counts.unknown ? '检查未完整' : '检查项已完成';
    const Icon = !checks.length ? ShieldAlert : counts.review ? CircleAlert : counts.unknown ? CircleHelp : CircleCheck;
    return <section className="analysis-hero" aria-label="体检概况">
        <div className={'analysis-hero-mark ' + (counts.review ? 'needs-review' : counts.unknown ? 'incomplete' : 'clear')}><Icon size={22}/></div>
        <div className="analysis-hero-copy"><span>SECURITY POSTURE / EVIDENCE FIRST</span><h3>{status}</h3><p>{assessment?.summary ?? '等待资产体检信息'}</p></div>
        <div className="analysis-hero-total"><strong>{checks.length || assetCount}</strong><span>{checks.length ? '项检查' : '个资产'}</span></div>
        {checks.length > 0 && <div className="check-coverage" aria-label={`通过 ${counts.pass} 项，需复核 ${counts.review} 项，未检查 ${counts.unknown} 项`}>
            <div className="coverage-track"><i className="coverage-pass" style={{ width: `${counts.pass / checks.length * 100}%` }}/><i className="coverage-review" style={{ width: `${counts.review / checks.length * 100}%` }}/><i className="coverage-unknown" style={{ width: `${counts.unknown / checks.length * 100}%` }}/></div>
            <div className="coverage-legend"><span><i className="coverage-pass"/>通过 {counts.pass}</span><span><i className="coverage-review"/>复核 {counts.review}</span><span><i className="coverage-unknown"/>未知 {counts.unknown}</span></div>
        </div>}
    </section>;
}
