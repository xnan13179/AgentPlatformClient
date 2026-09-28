import { Activity, ArrowRight, Hexagon, Layers3, Server, ShieldCheck } from "lucide-react";
import type { WorkspaceContext } from "../../../workspace/contracts";
import type { useDeployment } from "../state/useDeployment";
import { deploymentStatusLabel, getDeploymentOverview, templateName } from "../model/overview";

export default function DeploymentOverview({
  context,
  model,
  onEdit,
  onHost,
}: {
  context: WorkspaceContext;
  model: ReturnType<typeof useDeployment>;
  onEdit: () => void;
  onHost: (id: string) => void;
}) {
  const overview = getDeploymentOverview(context.topology.snapshot, model.instances);
  const { byStatus, recent } = overview;
  return (
    <div className="deployment-overview">
      <div className="deployment-overview-intro">
        <div>
          <span className="eyebrow">CURRENT TASK · DEPLOYMENT OVERVIEW</span>
          <h2>当前任务概览</h2>
          <p>资产输入：{context.sourceTitle ?? "当前任务资产"} · {context.topology.snapshot.label}（{context.topology.snapshot.nodes.length} 台资产）。创建任务时复制的快照；以下部署状态均为本地模拟。</p>
          {context.topology.snapshot.demo && <small className="deployment-source-note">当前使用演示资产快照。</small>}
          {!!context.topology.snapshot.warnings.length && <small className="deployment-source-note">源快照有 {context.topology.snapshot.warnings.length} 项证据缺口；请在原拓扑任务中核对。</small>}
        </div>
      </div>

      <div className="deployment-overview-stats">
        <article><Server size={19} /><span>可部署主机</span><strong>{overview.eligibleHosts.length}</strong><small>当前数据集内满足部署条件</small></article>
        <article><ShieldCheck size={19} /><span>已覆盖主机</span><strong>{overview.activeHosts.size}</strong><small>存在模拟运行实例</small></article>
        <article><Hexagon size={19} /><span>蜜点实例</span><strong>{model.instances.length}</strong><small>{byStatus.running} 运行 · {byStatus.deploying} 启动中 · {byStatus.failed} 需复核</small></article>
        <article><Activity size={19} /><span>主机覆盖率</span><strong>{overview.coverage}%</strong><small>已覆盖 / 可部署主机</small></article>
      </div>

      <div className="deployment-overview-grid">
        <section className="deployment-overview-card">
          <div className="section-title"><h3>类型分布</h3><small>按当前任务的实例统计</small></div>
          <div className="deployment-template-list">
            {overview.byTemplate.map((template) => (
              <div key={template.id}>
                <span>{template.name}</span>
                <div className="deployment-template-track"><i style={{ width: `${model.instances.length ? (template.count / model.instances.length) * 100 : 0}%` }} /></div>
                <strong>{template.count}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="deployment-overview-card">
          <div className="section-title"><h3>部署状态</h3><small>模拟状态 · 非真实服务健康检查</small></div>
          <div className="deployment-status-list">
            <div><span className="dot green" />模拟运行中 <strong>{byStatus.running}</strong></div>
            <div><span className="dot blue" />模拟启动中 <strong>{byStatus.deploying}</strong></div>
            <div><span className="dot amber" />需复核 <strong>{byStatus.failed}</strong></div>
          </div>
          <div className="deployment-coverage">
            <Layers3 size={16} /><span>可部署主机覆盖</span><strong>{overview.activeHosts.size} / {overview.eligibleHosts.length}</strong>
          </div>
        </section>
      </div>

      <section className="deployment-overview-card deployment-overview-instances">
        <div className="section-title"><h3>全部蜜点实例 <span>{model.instances.length}</span></h3><small>点击目标主机进入蜜点部署</small></div>
        {recent.length ? (
          <div className="deployment-overview-table-wrap">
            <table><thead><tr><th>蜜点类型</th><th>目标主机</th><th>模拟位置</th><th>交互等级</th><th>状态</th><th></th></tr></thead>
              <tbody>{recent.map((instance) => (
                <tr key={instance.id}>
                  <td>{instance.catalogName ?? templateName(instance.template)}</td>
                  <td>{overview.hostNames.get(instance.host) ?? "目标已不在资产数据中"}</td>
                  <td className="mono">{instance.ip}:{instance.port}</td>
                  <td>{instance.level}</td>
                  <td><span className={`deployment-overview-status ${instance.status}`}>{deploymentStatusLabel[instance.status]}</span></td>
                  <td><button onClick={() => onHost(instance.host)} disabled={!overview.hostNames.has(instance.host)}>查看主机 <ArrowRight size={13} /></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : (
          <div className="deployment-overview-empty"><Hexagon size={25} /><strong>还没有蜜点实例</strong><p>在全局仓库配置蜜点后，进入蜜点部署选择目标主机。</p><button onClick={onEdit}>进入蜜点部署 <ArrowRight size={14} /></button></div>
        )}
      </section>
    </div>
  );
}
