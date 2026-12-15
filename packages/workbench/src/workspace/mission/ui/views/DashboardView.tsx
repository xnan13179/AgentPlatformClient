import { useMemo } from 'react';
import { Activity, ArrowUpRight, Download, FileCode2, FileText, Server, ShieldAlert, Wrench } from 'lucide-react';
import type { Session } from '../../model/types';
import { collectSessionAssets, collectSessionFindings, exportHtmlReport, exportJsonReport, exportMarkdownReport } from './reportExport';

export default function DashboardView({
    session,
    onOpenAssets,
    onOpenFindings,
    onOpenTools,
}: {
    session: Session;
    onOpenAssets: () => void;
    onOpenFindings: () => void;
    onOpenTools: () => void;
}) {
    const stats = useMemo(() => {
        const assets = collectSessionAssets(session);
        const findings = collectSessionFindings(session);
        const severity = { critical: 0, high: 0, medium: 0, low: 0 };
        const categories = new Map<string, number>();
        for (const f of findings) {
            if (f.severity in severity) severity[f.severity as keyof typeof severity] += 1;
            const cat = f.category || '配置与暴露';
            categories.set(cat, (categories.get(cat) || 0) + 1);
        }
        const portCounts = new Map<string, number>();
        let totalServices = 0;
        for (const a of assets) {
            for (const svc of a.services || []) {
                totalServices += 1;
                const key = svc.split(' · ')[0] || svc;
                portCounts.set(key, (portCounts.get(key) || 0) + 1);
            }
        }
        return {
            assets,
            findings,
            totalServices,
            severity,
            steps: session.remote?.executedTools?.length || session.completed,
            topCategories: [...categories.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
            topPorts: [...portCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
        };
    }, [session]);

    const totalFindings = stats.findings.length;
    const highTotal = stats.severity.critical + stats.severity.high;
    const maxPortCount = Math.max(1, ...stats.topPorts.map(([, c]) => c));

    return <div className="view-scroll">
        <div className="view-container">
            <div className="task-subbar">
                <span className="task-subbar-info">{session.title} · {stats.steps} 步执行记录</span>
                <div className="task-subbar-actions">
                    <button type="button" className="view-btn primary" onClick={() => exportHtmlReport(session.title, stats.assets, stats.findings)}><FileCode2 size={13}/>HTML 报告</button>
                    <button type="button" className="view-btn" onClick={() => exportMarkdownReport(session.title, stats.assets, stats.findings)}><FileText size={13}/>Markdown</button>
                    <button type="button" className="view-btn" onClick={() => exportJsonReport(session.title, stats.assets, stats.findings)}><Download size={13}/>JSON</button>
                </div>
            </div>

            <section className="dash-kpi-grid" aria-label="当前任务指标">
                <article className="dash-kpi clickable" onClick={onOpenAssets}>
                    <span className="dash-kpi-icon teal"><Server size={17}/></span>
                    <div><small>发现资产</small><strong>{stats.assets.length}</strong></div>
                </article>
                <article className="dash-kpi clickable" onClick={onOpenAssets}>
                    <span className="dash-kpi-icon blue"><Activity size={17}/></span>
                    <div><small>开放服务</small><strong>{stats.totalServices}</strong></div>
                </article>
                <article className="dash-kpi clickable" onClick={onOpenFindings}>
                    <span className={'dash-kpi-icon ' + (highTotal > 0 ? 'red' : 'amber')}><ShieldAlert size={17}/></span>
                    <div><small>{highTotal > 0 ? `问题 (${highTotal}高危)` : '待处理问题'}</small><strong>{totalFindings}</strong></div>
                </article>
                <article className="dash-kpi clickable" onClick={onOpenTools}>
                    <span className="dash-kpi-icon indigo"><Wrench size={17}/></span>
                    <div><small>已执行步骤</small><strong>{stats.steps}</strong></div>
                </article>
            </section>

            <div className="dash-analytics-grid">
                <section className="view-card">
                    <div className="view-card-head">
                        <h2>风险分布</h2>
                        <button type="button" className="link-btn" onClick={onOpenFindings}>查看问题 <ArrowUpRight size={13}/></button>
                    </div>
                    <div className="sev-bars">
                        {([
                            ['critical', '严重', stats.severity.critical],
                            ['high', '高危', stats.severity.high],
                            ['medium', '中危', stats.severity.medium],
                            ['low', '低危', stats.severity.low],
                        ] as const).map(([key, label, count]) => (
                            <div key={key} className="sev-bar-row">
                                <span className={'sev-tag ' + key}>{label}</span>
                                <div className="bar-track">
                                    <div className={'bar-fill ' + key} style={{ width: totalFindings ? `${Math.max(count ? 4 : 0, (count / totalFindings) * 100)}%` : '0%' }}/>
                                </div>
                                <strong>{count}</strong>
                            </div>
                        ))}
                    </div>
                    {stats.topCategories.length > 0 && <div className="dash-cat-chips">
                        {stats.topCategories.map(([cat, count]) => <span key={cat} className="cat-chip">{cat} <b>{count}</b></span>)}
                    </div>}
                </section>

                <section className="view-card">
                    <div className="view-card-head">
                        <h2>开放端口分布</h2>
                        <button type="button" className="link-btn" onClick={onOpenAssets}>查看资产 <ArrowUpRight size={13}/></button>
                    </div>
                    {stats.topPorts.length === 0 ? <div className="view-empty compact">
                        <Activity size={20}/><p>暂无开放端口记录</p>
                    </div> : <div className="port-bars">
                        {stats.topPorts.map(([label, count]) => (
                            <div key={label} className="port-bar-row">
                                <code>{label}</code>
                                <div className="bar-track">
                                    <div className="bar-fill port" style={{ width: `${Math.max(8, (count / maxPortCount) * 100)}%` }}/>
                                </div>
                                <strong>{count}</strong>
                            </div>
                        ))}
                    </div>}
                </section>
            </div>
        </div>
    </div>;
}
