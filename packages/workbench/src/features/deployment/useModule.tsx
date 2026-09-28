import "./styles.css";
import { ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useStored } from "../../task/state/storage";
import NetworkInspectorViews from "../../workspace/NetworkInspectorViews";
import TaskActivity from "../../workspace/TaskActivity";
import type {
  GraphDecorations,
  WorkspaceContext,
  WorkspaceModule,
} from "../../workspace/contracts";
import DeploymentInspector from "./ui/DeploymentInspector";
import type { HoneypointCatalogItem } from "../../../../contracts/src/network";
import { kindTemplate } from "./model/catalog";
import HoneypointWarehouse from "./ui/HoneypointWarehouse";
import DeploymentOverview from "./ui/DeploymentOverview";
import DeploymentRepository from "./ui/DeploymentRepository";
import DeploymentWorkspace from "./ui/DeploymentWorkspace";
import { deployable, templates } from "./model/data";
import { useDeployment } from "./state/useDeployment";
export function useDeploymentModule(
  context: WorkspaceContext,
): WorkspaceModule {
  const { snapshot, setSelected, setEdge } = context.topology;
  const { notify, current, job } = context;
  const [rightView, setRightView] = useStored(
    context.taskId + ".deployment.rightView",
    "details",
    undefined,
    context.isDeploymentTask,
  );
  const [view, setView] = useState<"overview" | "editor">("overview");
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);
  const selectedCatalog = context.catalog.find((item) => item.id === selectedCatalogId && item.enabled) ?? context.catalog.find((item) => item.enabled);
  function showOverview() {
    setView("overview");
    setRightView("details");
  }
  function showEditor() {
    setView("editor");
    setRightView("repository");
    context.openDetails();
  }
  const deployment = useDeployment(context.taskId, snapshot, notify, context.isDeploymentTask);
  const {
    instances,
    draft,
    chosenTemplate,
    showRecommendations,
    setShowRecommendations,
    logs,
    recommendations,
  } = deployment;
  function chooseHost(id: string, choice?: string) {
    setView("editor");
    setRightView("details");
    setSelected(id);
    setEdge(null);
    context.openDetails();
    const catalogItem: HoneypointCatalogItem | undefined = context.catalog.find((item) => item.id === choice && item.enabled) ?? (choice ? undefined : selectedCatalog);
    if (catalogItem) {
      setSelectedCatalogId(catalogItem.id);
      deployment.chooseHost(id, kindTemplate[catalogItem.kind], catalogItem);
    } else if (choice && templates.some((template) => template.id === choice)) {
      deployment.chooseHost(id, choice as typeof chosenTemplate);
    } else {
      notify("请先在全局蜜点仓库保存并启用一份配置。");
    }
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
    acceptedDropTypes: context.catalog.filter((item) => item.enabled).map((item) => item.id),
  };
  const details = (
    <DeploymentInspector
      context={context}
      model={deployment}
      chooseHost={chooseHost}
      catalog={context.catalog}
    />
  );
  const editor = (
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
    taskStatus: instances.some((instance) => instance.status === "running") ? "模拟运行中" : instances.length ? "待复核" : "待部署",
    eyebrow: "DECEPTION WORKSPACE",
    summary: view === "overview" ? "查看当前任务的蜜点分布、覆盖与状态" : "把诱饵放在值得观察的位置",
    modeLabel: view === "editor" ? "部署编辑模式" : undefined,
    showJobPanel: false,
    showTaskProgress: false,
    showInspector: view === "editor",
    inspectorTitle: "部署配置",
    detailLabel: "配置",
    footer: "选择位置，配置诱饵策略",
    footerHint: "选择模板与目标主机，预检后确认部署",
    workspaceTabs: [
      { id: "overview", label: "全局概览", selected: view === "overview", onSelect: showOverview },
      { id: "editor", label: "蜜点部署", selected: view === "editor", onSelect: showEditor },
    ],
    warehouse: <HoneypointWarehouse items={context.catalog} setItems={context.setCatalog} notify={notify} />,
    workspace: view === "overview" ? <DeploymentOverview context={context} model={deployment} onEdit={showEditor} onHost={chooseHost} /> : editor,
    heading: view === "overview" ? <button className="primary" onClick={showEditor}>进入蜜点部署 <ArrowRight size={15} /></button> : (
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
      rightView === "repository" ? (
        <DeploymentRepository items={context.catalog} selectedId={selectedCatalog?.id} onSelect={setSelectedCatalogId} chooseHost={chooseHost} draftHost={draft?.host} openWarehouse={context.openWarehouse} />
      ) : rightView === "details" ? (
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
    inspectorTabs: [
      {id: "details", label: "配置"},
      {id: "repository", label: "可用蜜点"},
      {id: "connections", label: "关联"},
      {id: "risk", label: "风险"},
      {id: "activity", label: "进展"},
    ],
    onActivate: showOverview,
    decorations,
    commands: {
      "deployment.prepare": (id) => {
        context.navigate("deployment");
        if (context.isDeploymentTask) chooseHost(id);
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
            showEditor();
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
            if (!context.isDeploymentTask) return "请先创建独立的蜜点部署任务，并选择内网体检资产快照。";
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
