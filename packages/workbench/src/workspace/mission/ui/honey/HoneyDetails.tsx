import { useState } from 'react';
import { Package, Maximize2, Minimize2, FileKey2, Activity } from 'lucide-react';
import { investigationCases } from '../../model/investigation';
import type { HoneyDeployment, Investigation } from '../../model/types';
export default function HoneyDetails({ records, investigation, compact = false, nodeId = '', onExpand, onClose }: {
    records: HoneyDeployment[];
    investigation?: Investigation;
    compact?: boolean;
    nodeId?: string;
    onExpand?: () => void;
    onClose?: () => void;
}) {
    const [selected, setSelected] = useState(nodeId);
    const record = records.find(r => r.nodeId === selected) ?? records[0];
    const events = investigationCases(investigation).flatMap(value => value.chain.filter(e => e.sourceNode === record?.nodeId || e.targetNode === record?.nodeId).map(event => ({ ...event, caseTitle: value.title })));
    return <section className={'honey-details ' + (compact ? 'honey-compact' : 'honey-expanded')} aria-label="蜜点信息"><header><div><Package size={20}/><div><h2>蜜点信息</h2><small>{records.length} 个蜜点 · 配置与触发记录</small></div></div>{onExpand && <button aria-label="展开蜜点详情" onClick={onExpand}><Maximize2 size={15}/></button>}{onClose && <button aria-label="关闭蜜点详情" onClick={onClose}><Minimize2 size={16}/></button>}</header><div className="honey-scroll">{!record ? <div className="detail-empty"><Package size={32}/><h3>尚无蜜点记录</h3><p>蜜点部署阶段完成后可查看配置、位置及触发信息。</p></div> : <>{records.length > 1 && <nav className="honey-records">{records.map(r => <button key={r.id} aria-pressed={r.id === record.id} onClick={() => setSelected(r.nodeId)}>{r.asset} · {r.ip}</button>)}</nav>}<article className="honey-summary"><FileKey2 size={25}/><div><h3>{record.name}</h3><small>{record.kind} · {record.status}</small></div><span>{record.verified ? '已验证' : '记录标记'}</span></article><dl className="honey-fields"><dt>资产</dt><dd>{record.asset}</dd><dt>地址</dt><dd>{record.ip}</dd><dt>诱饵</dt><dd>{record.file ?? '未记录文件名'}</dd>{!compact && <><dt>路径</dt><dd>{record.path ?? '历史任务未记录'}</dd><dt>模板</dt><dd>{record.template ?? '历史任务未记录'}</dd></>}</dl>{compact ? <button className="detail-open-button" onClick={onExpand}>查看配置与触发详情 ↗</button> : <><div className="honey-section"><h3>参数与监测策略</h3><div className="honey-parameters">{record.parameters?.map(p => <div key={p.name}><small>{p.name}</small><strong>{p.value}</strong></div>)}</div><p>{record.policy ?? '历史记录中未提供部署策略。'}</p><div className="sensor-tags">{record.sensors.map(s => <span key={s}>{s}</span>)}</div></div><div className="honey-section"><h3><Activity size={15}/>关联事件</h3>{events.length ? events.map(e => <article className="honey-event" key={e.id}><time>{e.time}</time><div><small className="honey-event-case">{e.caseTitle}</small><strong>{e.title}</strong><p>{e.action ?? e.detail}</p><code>{e.evidence}</code></div></article>) : <p>当前快照尚无关联触发事件。</p>}</div></>}<details className="detail-provenance"><summary>部署记录来源</summary><p>{record.source} · {record.evidence ?? '证据未提供'} · 未执行真实部署</p></details></>}</div></section>;
}
