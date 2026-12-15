import { Activity, ChevronDown, CircleAlert, CircleCheck, CircleHelp, FileSearch } from 'lucide-react';
import type { Assessment } from '../../../../../../contracts/src/mission/assessment';

export default function HealthCheckList({ checks }: { checks: NonNullable<Assessment['checks']> }) {
    const counts = { pass: 0, review: 0, unknown: 0 };
    for (const check of checks) counts[check.status]++;
    return <>
        <div className="check-list-heading"><div><Activity size={16}/><h4>体检检查项</h4></div><span>{counts.pass} 通过 <b>·</b> {counts.review} 复核 <b>·</b> {counts.unknown} 未知</span></div>
        <div className="health-check-list" aria-label="主机体检检查项">{checks.map(check => {
            const Icon = check.status === 'pass' ? CircleCheck : check.status === 'review' ? CircleAlert : CircleHelp;
            return <section className={'health-check ' + check.status} key={check.id}>
                <div className="health-check-title"><Icon size={16}/><strong>{check.title}</strong><span>{({ pass: '通过', review: '需复核', unknown: '未检查' })[check.status]}</span></div>
                <p>{check.detail}</p>
                <details className="health-check-evidence"><summary><FileSearch size={13}/>查看证据与建议<ChevronDown size={13}/></summary><div className="health-check-evidence-body"><b>检测结果</b><p>{check.detail}</p>{check.recommendation && <><b>处理建议</b><p>{check.recommendation}</p></>}</div></details>
            </section>;
        })}</div>
    </>;
}
