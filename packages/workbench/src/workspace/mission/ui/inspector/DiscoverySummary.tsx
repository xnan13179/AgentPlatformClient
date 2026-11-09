import type { DiscoveryReport } from '../../../../../../contracts/src/local-agent';
import './discovery-summary.css';
const statuses: Record<string, string> = { completed: '已完成', partial: '部分完成', skipped: '已跳过', running: '进行中', planned: '未执行', unknown: '未记录' };

export default function DiscoverySummary({ report }: { report?: DiscoveryReport }) {
    if (!report) return null;
    const review = report.verification;
    return <details className="discovery-summary"><summary>发现覆盖 · {report.responded} 个响应资源 · {report.candidates} 个未证实在线地址</summary>
        {review && report.candidates > 0 && <div className="discovery-review-counts" aria-label="线索复核结果">{[['复核无响应', review.no_response], ['复核受限', review.limited], ['缺少记录', review.not_checked], ['待复核', review.pending]].filter(([, count]) => count).map(([label, count]) => <span key={label}>{label} {count}</span>)}</div>}
        <div className="discovery-table-scroll"><table aria-label="发现工具覆盖"><thead><tr><th>工具</th><th>记录</th><th>地址</th><th>状态</th></tr></thead><tbody>{report.tools.map(item => <tr key={item.tool}><td title={item.label || item.tool}>{item.label || item.tool}</td><td>{item.records}</td><td>{item.addressesWithRecords}</td><td>{statuses[item.stepStatus || 'unknown'] || '未记录'}</td></tr>)}</tbody></table></div>
    </details>;
}
