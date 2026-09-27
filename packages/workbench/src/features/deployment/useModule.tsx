import "./styles.css";
import {
  Database,
  FileKey,
  Globe,
  Hexagon,
  KeyRound,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useEffect } from "react";
import { useStored } from "../../tasks";
import NetworkInspectorViews from "../../workspace/NetworkInspectorViews";
import TaskActivity from "../../workspace/TaskActivity";
import type {
  GraphDecorations,
  WorkspaceContext,
  WorkspaceModule,
} from "../../workspace/contracts";
import DeploymentInspector from "./DeploymentInspector";
import DeploymentRepository from "./DeploymentRepository";
import DeploymentWorkspace from "./DeploymentWorkspace";
import { deployable, templates } from "./data";
import { useDeployment } from "./useDeployment";
const icons = {
  ssh: Terminal,
  web: Globe,
  database: Database,
  file: FileKey,
  credential: KeyRound,
  custom: Hexagon,
};
export function useDeploymentModule(
  context: WorkspaceContext,
): WorkspaceModule {
  const { snapshot, setSelected, setEdge } = context.topology;
  const { notify, current, job } = context;
  const [rightView, setRightView] = useStored(
    context.taskId + ".deployment.rightView",
    "details",
  );
  const deployment = useDeployment(context.taskId, snapshot, notify);
  const {
    instances,
    draft,
    setDraft,
    chosenTemplate,
    setChosenTemplate,
    showRecommendations,
    setShowRecommendations,
    logs,
    recommendations,
    draftAsset,
    draftError,
    deploy,
  } = deployment;
  function chooseHost(id: string, t = chosenTemplate) {
    setRightView("details");
    setSelected(id);
    setEdge(null);
    context.openDetails();
    deployment.chooseHost(id, t);
  }
  useEffect(() => {
    if (
      context.plan.steps.find((s) => s.id === "placement")?.status ===
      "completed"
    )
      setShowRecommendations(true);
  }, [context.plan.id, context.plan.version]);
  const decorations: GraphDecorations = {
    markers: instances,
    activeCount: instances.filter((i) => i.status === "running").length,
    previewHost: draft?.host,
    recommendations: showRecommendations
      ? recommendations.map((r) => r.id)
      : [],
    eligible: snapshot.nodes.filter(deployable).map((n) => n.id),
    acceptedDropTypes: templates.map((t) => t.id),
  };
  const sidebar = (
    <DeploymentRepository
      context={context}
      model={deployment}
      chooseHost={chooseHost}
    />
  );
  const details = (
    <DeploymentInspector
      context={context}
      model={deployment}
      chooseHost={chooseHost}
    />
  );
  const workspace = (
    <DeploymentWorkspace
      context={context}
      model={deployment}
      decorations={decorations}
      chooseHost={chooseHost}
      setRightView={setRightView}
    />
  );
  return {
    id: "deployment",
    title: "蜜点部署",
    eyebrow: "DECEPTION WORKSPACE",
    summary: "把诱饵放在值得观察的位置",
    inspectorTitle: "部署配置",
    detailLabel: "配置",
    footer: "选择位置，配置诱饵策略",
    footerHint: "选择模板与目标主机，预检后确认部署",
    sidebar,
    workspace,
    heading: (
      <button
        className="primary"
        onClick={() => {
          setShowRecommendations(!showRecommendations);
          notify(
            showRecommendations
              ? "已隐藏推荐位置"
              : "已标注推荐位置；点击节点可预览部署。",
          );
        }}
      >
        <Sparkles size={15} />
        {showRecommendations ? "隐藏推荐" : "智能推荐布点"}
      </button>
    ),
    inspector:
      rightView === "details" ? (
        details
      ) : rightView === "activity" ? (
        <TaskActivity job={job} logs={logs} />
      ) : (
        <NetworkInspectorViews
          view={rightView}
          snapshot={snapshot}
          current={current}
          markerCount={instances.filter((i) => i.host === current.id).length}
          onEdge={(e) => {
            setEdge(e);
            setRightView("connections");
          }}
          onSelect={(id) => {
            setSelected(id);
            setEdge(null);
          }}
        />
      ),
    rightView,
    setRightView,
    decorations,
    commands: {
      "deployment.prepare": (id) => {
        context.navigate("deployment");
        chooseHost(id);
      },
    },
    onDatasetReplaced: (next) => deployment.reconcile(next),
    reportSections: [
      "",
      "## 布点建议",
      ...recommendations.map((r) => "- " + r.id + "：" + r.reason),
    ],
    assistant: {
      label: current.name + " · " + current.ip,
      suggestions: ["推荐布点位置", "这个节点详情"],
      context: {
        asset: current,
        connections: snapshot.edges.filter(
          (e) => e.source === current.id || e.target === current.id,
        ),
        deployments: instances
          .filter((i) => i.host === current.id)
          .map((i) => ({ ...i, status: "模拟 " + i.status })),
      },
      reply: () =>
        `当前资产：${current.name}（${current.ip}）。${deployable(current) ? "可配置蜜点，请核对业务端口。" : "未满足纳管主机部署条件。"}当前仅提供部署预览与模拟状态。`,
      actions: [
        {
          id: "deployment.recommend",
          matches: (text) => /推荐|选址|布点/.test(text),
          run: () => {
            context.navigate("deployment");
            setShowRecommendations(true);
            return recommendations.length
              ? "推荐位置已用紫色虚线圈标注：\n" +
                  recommendations
                    .map(
                      (r) =>
                        `${snapshot.nodes.find((n) => n.id === r.id)?.name}：${r.reason}`,
                    )
                    .join("\n")
              : "当前没有新的可推荐位置。";
          },
        },
        {
          id: "deployment.prepare",
          matches: (text) => /部署/.test(text),
          run: (text) => {
            context.navigate("deployment");
            chooseHost(
              current.id,
              /数据库/.test(text)
                ? "database"
                : /web/i.test(text)
                  ? "web"
                  : "ssh",
            );
            return "已进入部署配置。请核查目标、端口、镜像与交互等级，再确认模拟部署。";
          },
        },
      ],
    },
  };
}
