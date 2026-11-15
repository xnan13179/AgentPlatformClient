import { ShieldCheck } from 'lucide-react';
import type { Assessment } from '../../../../../../contracts/src/mission/assessment';

export default function HealthOverview({ assessments, onShowAll }: { assessments: Assessment[]; onShowAll: () => void }) {
    const checks = assessments.flatMap(item => item.checks ?? []);
    const counts = { pass: 0, review: 0, unknown: 0 };
    for (const check of checks) counts[check.status]++;
    return <section className="analysis-hero" aria-label="体检概况">
        <div className="analysis-hero-mark"><ShieldCheck size={22}/></div>
        <div className="analysis-hero-copy"><h3>资产体检总览</h3></div>
        <button className="analysis-hero-total" onClick={onShowAll} aria-label="显示全部资产"><strong>{assessments.length}</strong><span>个资产</span></button>
        {checks.length > 0 && <div className="check-coverage" aria-label={`通过 ${counts.pass} 项，需复核 ${counts.review} 项，未检查 ${counts.unknown} 项`}>
            <div className="coverage-track"><i className="coverage-pass" style={{ width: `${counts.pass / checks.length * 100}%` }}/><i className="coverage-review" style={{ width: `${counts.review / checks.length * 100}%` }}/><i className="coverage-unknown" style={{ width: `${counts.unknown / checks.length * 100}%` }}/></div>
            <div className="coverage-legend"><span><i className="coverage-pass"/>通过 {counts.pass}</span><span><i className="coverage-review"/>复核 {counts.review}</span><span><i className="coverage-unknown"/>未知 {counts.unknown}</span></div>
        </div>}
    </section>;
}
