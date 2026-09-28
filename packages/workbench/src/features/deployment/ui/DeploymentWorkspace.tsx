import { Hexagon, Trash2 } from "lucide-react";
import type {
  GraphDecorations,
  WorkspaceContext,
} from "../../../workspace/contracts";
import GraphPanel from "../../../workspace/graph/GraphPanel";
import Metrics from "../../../workspace/Metrics";
import { templates } from "../model/data";
import type { useDeployment } from "../state/useDeployment";
export default function DeploymentWorkspace({
  context,
  model: deployment,
  decorations,
  chooseHost,
  setRightView,
}: {
  context: WorkspaceContext;
  model: ReturnType<typeof useDeployment>;
  decorations: GraphDecorations;
  chooseHost: (id: string, t?: string) => void;
  setRightView: (v: string) => void;
}) {
  const { notify } = context;
  const { instances, draft, showRecommendations, recommendations } = deployment;
  return (
    <>
      <Metrics
        label="DEPLOYMENT"
        items={[
          ["可部署主机", decorations.eligible.length, "eligible"],
          [
            "蜜点实例",
            instances.filter((i) => i.status === "running").length,
            "purple",
          ],
          ["配置预览", draft ? 1 : 0, "amber"],
          [
            "推荐位置",
            showRecommendations ? recommendations.length : 0,
            "blue",
          ],
        ]}
      />
      <GraphPanel
        context={context}
        decorations={decorations}
        editing
        onSelect={(id) => chooseHost(id)}
        onDrop={(id, t) => {
          if (context.catalog.some((item) => item.id === t && item.enabled))
            chooseHost(id, t);
        }}
        onInspectEdge={() => setRightView("connections")}
      />
      <section className="instances">
        <div className="section-title">
          <h3>
            蜜点实例 <span>{instances.length}</span>
          </h3>
          <small>按目标主机查看监听端口与实例状态</small>
        </div>
        {instances.length ? (
          instances.map((i) => (
            <div className="instance-row" key={i.id}>
              <Hexagon size={19} />
              <div>
                <strong>
                  {i.catalogName ?? templates.find((t) => t.id === i.template)?.name ?? i.template}
                </strong>
                <small>
                  {i.ip}:{i.port} · {i.level}
                </small>
              </div>
              <span
                className={
                  "status-pill " + (i.status === "running" ? "green" : "amber")
                }
              >
                {i.status === "running"
                  ? "模拟运行中"
                  : i.status === "failed"
                    ? "启动已中断"
                    : "模拟启动中"}
              </span>
              <button
                className="icon-button"
                aria-label={`移除${i.ip}:${i.port}实例`}
                onClick={() => {
                  deployment.remove(i.id);
                  notify("已移除模拟实例。");
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        ) : (
          <div className="empty-instances">
            <Hexagon size={24} />
            <span>从右侧“可用蜜点”拖一份配置到蓝色节点，创建第一份部署预览。</span>
          </div>
        )}
      </section>
    </>
  );
}
