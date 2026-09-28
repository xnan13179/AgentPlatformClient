import { useEffect, useMemo, useState } from "react";
import type { WorkspaceContext } from "../../../workspace/contracts";
import { inventorySummary } from "../model/inventory-summary.mjs";

export default function TopologyInventory({ context, inspect }: {
  context: WorkspaceContext;
  inspect: () => void;
}) {
  const { snapshot, count, geometry, setSelected, setEdge, setFilter } = context.topology;
  const [query, setQuery] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  useEffect(() => {
    if (pendingQuestion && context.current.id === pendingQuestion) {
      setPendingQuestion(null); context.ask("这个节点详情");
    }
  }, [pendingQuestion, context]);
  const rows = useMemo(() => inventorySummary(snapshot), [snapshot]);
  const shown = rows.slice(0, count).filter(row =>
    `${row.name} ${row.ip}`.toLowerCase().includes(query.trim().toLowerCase()));
  const unknown = rows.filter(row => row.missingType).length;
  const isolated = rows.filter(row => row.relationshipUnknown).length;
  const select = (id: string) => {
    setFilter("all"); setSelected(id); setEdge(null); inspect(); context.openDetails();
  };
  return <details className="topology-inventory">
    <summary>拓扑构建明细 · {rows.length} 台资产已记录 · {unknown} 台类型待识别</summary>
    <div className="topology-results">
      <article><strong>01 数据接入</strong><p>{context.sourceLabel}</p><small>采集时间：{snapshot.collectedAt}</small></article>
      <article><strong>02 资产整理</strong><p>已呈现 {Math.min(count, rows.length)} / {rows.length} 台</p><small>{unknown} 台类型待识别；{rows.filter(row => row.missingOS).length} 台系统信息待补充</small></article>
      <article><strong>03 关系推导</strong><p>{snapshot.edges.length} 条关系 · {isolated} 台关系未知</p><small>邻居证据 {snapshot.edges.filter(e => e.kind === 'physical').length} · 推测 {snapshot.edges.filter(e => e.kind === 'inferred').length} · 通信 {snapshot.edges.filter(e => e.kind === 'communication').length}</small></article>
      <article><strong>04 拓扑布局</strong><p>{context.topology.layoutMode === 'subnet' ? '分区布局' : '层级布局'} · {context.graphView.toUpperCase()}</p><small>{Object.keys(geometry.positions).length} 个位置已计算；布局不证明实际连接</small></article>
    </div>
    <p>以上为当前数据处理结果，任务是否完成以执行进度为准。已记录端口不等于已识别服务；关系未知不代表设备离线。</p>
    {!!snapshot.warnings.length && <details className="topology-gaps"><summary>查看 {snapshot.warnings.length} 项证据缺口</summary><ul>{snapshot.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul></details>}
    <label>查找已呈现资产<input aria-label="查找拓扑资产" value={query} onChange={e => setQuery(e.target.value)} placeholder="名称或 IP" /></label>
    <div className="topology-inventory-table"><table><thead><tr><th>资产 / IP</th><th>设备类型</th><th>已记录端口</th><th>连接状态</th><th>操作</th></tr></thead><tbody>
      {shown.map(row => <tr key={row.id}><td><button onClick={() => select(row.id)}>{row.name}</button><small>{row.ip}</small></td><td>{row.missingType ? '待识别' : row.type}</td><td>{row.portsRecorded ? row.ports.join(', ') : '未记录开放端口'}</td><td>{row.relationshipUnknown ? '关系未知' : '有连接证据'}</td><td><button onClick={() => { select(row.id); setPendingQuestion(row.id); }}>询问节点</button></td></tr>)}
    </tbody></table></div>
    {!shown.length && <p role="status">{rows.length ? '当前已呈现资产中没有匹配项。' : '尚未收到资产数据。'}</p>}
  </details>;
}
