import type { Assessment, Finding } from '../../../../../../contracts/src/mission/assessment';

export const isExposure = (finding: Finding) => finding.kind === 'exposure' || finding.category === '网络暴露面';

export default function IssueSummary({ assessments, onSelect }: { assessments: Assessment[]; onSelect: (id: string) => void }) {
    const grouped = new Map<string, { finding: Finding; assets: Assessment[] }>();
    for (const asset of assessments) for (const finding of asset.findings) {
        const key = finding.issueKey || finding.title;
        const group = grouped.get(key) || { finding, assets: [] };
        if (!group.assets.some(item => item.nodeId === asset.nodeId)) group.assets.push(asset);
        grouped.set(key, group);
    }
    const rank = { critical: 4, high: 3, medium: 2, low: 1 };
    const groups = [...grouped.values()].sort((a, b) => rank[b.finding.severity] - rank[a.finding.severity] || b.assets.length - a.assets.length);
    if (!groups.length) return null;
    return <details className="network-issue-summary"><summary>问题与端口分析 · {groups.length} 类</summary>
        {groups.map(({ finding, assets }) => <div className="network-issue-row" key={finding.issueKey || finding.title}>
            <span className={'severity-dot ' + finding.severity}/><div><strong>{finding.title}</strong>
                <span>{assets.length} 个资产 · {finding.cves?.join('、') || finding.category}</span>
                <div className="issue-asset-links">{assets.map(asset => <button key={asset.nodeId} onClick={() => onSelect(asset.nodeId)}>{asset.ip}</button>)}</div>
            </div></div>)}
    </details>;
}
