import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Crosshair, Download, Search, Server, Wrench } from 'lucide-react';
import type { Session } from '../../model/types';
import { collectSessionAssets, collectSessionFindings, exportAssetsCsv, exportJsonReport } from './reportExport';

const WEB_HINTS = /http|https|80|443|8080|8443|3000|8000|9000/i;
const DB_MGMT_HINTS = /mysql|postgres|redis|mongo|mssql|oracle|ssh|smb|rdp|vnc|ftp|telnet|snmp|winrm|22|21|23|445|3306|3389|6379|5432|27017|1433/i;

export default function AssetsView({
    session,
    onLocateAsset,
    onRerunAsset,
}: {
    session: Session;
    onLocateAsset: (nodeId: string) => void;
    onRerunAsset: (nodeId: string) => void;
}) {
    const [filter, setFilter] = useState<'all' | 'risk' | 'web' | 'db'>('all');
    const [query, setQuery] = useState('');

    const assets = useMemo(() => collectSessionAssets(session), [session]);
    const findings = useMemo(() => collectSessionFindings(session), [session]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return assets.filter(a => {
            const joined = `${a.name} ${a.ip} ${a.type} ${(a.services || []).join(' ')} ${(a.discoveryMethods || []).join(' ')}`.toLowerCase();
            if (filter === 'risk' && a.findingCount === 0) return false;
            if (filter === 'web' && !WEB_HINTS.test(joined)) return false;
            if (filter === 'db' && !DB_MGMT_HINTS.test(joined)) return false;
            if (needle && !joined.includes(needle)) return false;
            return true;
        });
    }, [assets, filter, query]);

    return <div className="view-scroll">
        <div className="view-container">
            <section className="view-card">
                <div className="view-toolbar">
                    <div className="seg-group" role="tablist" aria-label="资产筛选">
                        <button type="button" role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>全部 ({assets.length})</button>
                        <button type="button" role="tab" aria-selected={filter === 'risk'} onClick={() => setFilter('risk')}>有风险</button>
                        <button type="button" role="tab" aria-selected={filter === 'web'} onClick={() => setFilter('web')}>Web</button>
                        <button type="button" role="tab" aria-selected={filter === 'db'} onClick={() => setFilter('db')}>数据库/管理口</button>
                    </div>
                    <div className="toolbar-right">
                        <div className="view-search">
                            <Search size={13}/>
                            <input type="search" aria-label="搜索资产" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索 IP、端口或服务…"/>
                        </div>
                        <button type="button" className="view-btn" disabled={!filtered.length} onClick={() => exportAssetsCsv(filtered)}><Download size={13}/>CSV</button>
                        <button type="button" className="view-btn" disabled={!filtered.length} onClick={() => exportJsonReport(session.title, filtered, findings)}><Download size={13}/>JSON</button>
                    </div>
                </div>

                {filtered.length === 0 ? <div className="view-empty compact">
                    <Server size={24}/>
                    <strong>{assets.length ? '无匹配资产' : '暂无已发现资产'}</strong>
                </div> : <div className="data-table-wrap">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>资产 / IP</th>
                                <th>类型</th>
                                <th>开放端口与服务</th>
                                <th>问题</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(asset => (
                                <tr key={asset.id}>
                                    <td>
                                        <div className="asset-cell">
                                            <strong>{asset.name}</strong>
                                            <code className="mono-pill">{asset.ip}</code>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="asset-type-cell">
                                            <span>{asset.type}</span>
                                            <small className={asset.observationState === 'candidate' ? 'cand' : 'live'}>
                                                {asset.observationState === 'candidate' ? '候选' : '已响应'}
                                            </small>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="service-pills">
                                            {(asset.services || []).length > 0
                                                ? asset.services.slice(0, 6).map(svc => <span key={svc} className="svc-pill">{svc}</span>)
                                                : <span className="muted-text">—</span>}
                                            {(asset.services || []).length > 6 && <span className="svc-pill more">+{asset.services.length - 6}</span>}
                                        </div>
                                    </td>
                                    <td>
                                        {asset.findingCount > 0
                                            ? <span className={'finding-count ' + (asset.highCount > 0 ? 'high' : 'med')}>
                                                <AlertTriangle size={12}/>{asset.findingCount}{asset.highCount > 0 ? ` (${asset.highCount}高)` : ''}
                                            </span>
                                            : <span className="finding-count ok"><CheckCircle2 size={12}/>0</span>}
                                    </td>
                                    <td>
                                        <div className="row-actions">
                                            <button type="button" className="table-action-btn" onClick={() => onLocateAsset(asset.id)}><Crosshair size={12}/>拓扑</button>
                                            <button type="button" className="table-action-btn accent" onClick={() => onRerunAsset(asset.id)}><Wrench size={12}/>重跑</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>}
            </section>
        </div>
    </div>;
}
