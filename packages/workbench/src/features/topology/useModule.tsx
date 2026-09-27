import "./styles.css";
import { Pause, Play, Upload } from "lucide-react";
import { jobLabels } from "../../JobPanel";
import { useStored } from "../../tasks";
import type {
  GraphDecorations,
  WorkspaceContext,
  WorkspaceModule,
} from "../../workspace/contracts";
import { emptyDecorations } from "../../workspace/contracts";
import NetworkInspectorViews from "../../workspace/NetworkInspectorViews";
import TaskActivity from "../../workspace/TaskActivity";
import TopologyInspector from "./TopologyInspector";
import TopologyWorkspace from "./TopologyWorkspace";
export function useTopologyModule(
  context: WorkspaceContext,
  {
    onImport,
    resetData,
    onDeploy,
    decorations = emptyDecorations,
  }: {
    onImport: () => void;
    resetData: (raw: unknown) => void;
    onDeploy?: (id: string) => void;
    decorations?: GraphDecorations;
  },
): WorkspaceModule {
  const { topology, job, current } = context;
  const {
    snapshot,
    count,
    scanning,
    startScan,
    setEdge,
    setSelected,
    setLayoutMode,
  } = topology;
  const [rightView, setRightView] = useStored(
    context.taskId + ".rightView",
    "details",
  );
  return {
    id: "topology",
    title: "网络拓扑",
    eyebrow: "NETWORK INTELLIGENCE",
    summary: "发现资产，识别连接与暴露面",
    inspectorTitle: "资产与证据",
    detailLabel: "资产",
    footer: "发现资产，查看连接关系",
    footerHint: "点击节点查看资产，点击连线查看观测依据",
    rightView,
    setRightView,
    heading: (
      <>
        <button onClick={onImport}>
          <Upload size={14} />
          导入数据
        </button>
        <button
          disabled={
            topology.observed ||
            ["running", "paused", "waiting_manual"].includes(job.status)
          }
          className="primary"
          onClick={startScan}
        >
          {scanning ? <Pause size={14} /> : <Play size={14} />}{" "}
          {topology.observed
            ? "按观测实时更新"
            : scanning
              ? "暂停发现"
              : count === snapshot.nodes.length
                ? "重播发现"
                : "开始发现"}
        </button>
      </>
    ),
    workspace: (
      <TopologyWorkspace
        context={context}
        resetData={resetData}
        decorations={decorations}
        onDeploy={onDeploy}
        setRightView={setRightView}
      />
    ),
    inspector:
      rightView === "details" ? (
        <TopologyInspector
          context={context}
          setRightView={setRightView}
          onDeploy={onDeploy}
        />
      ) : rightView === "activity" ? (
        <TaskActivity job={job} />
      ) : (
        <NetworkInspectorViews
          view={rightView}
          snapshot={snapshot}
          current={current}
          markerCount={
            onDeploy
              ? decorations.markers.filter((i) => i.host === current.id).length
              : undefined
          }
          onEdge={(e) => {
            setEdge(e);
            setRightView("details");
          }}
          onSelect={(id) => {
            setSelected(id);
            setEdge(null);
          }}
        />
      ),
    assistant: {
      label: current.name + " · " + current.ip,
      suggestions: [
        "开始内网体检",
        "这个节点详情",
        ...(onDeploy ? ["推荐布点位置"] : ["切换布局"]),
      ],
      context: {
        source: context.sourceLabel,
        asset: current,
        connections: snapshot.edges.filter(
          (e) => e.source === current.id || e.target === current.id,
        ),
      },
      reply: () => {
        const links = snapshot.edges.filter(
          (e) => e.source === current.id || e.target === current.id,
        );
        return `当前资产：${current.name}（${current.ip}）\n系统：${current.os || "尚未识别"} · ${current.managed ? "已纳管" : "未纳管"}\n已记录端口：${current.ports.join("、") || "未提供"}\n关联连接：${links.length} 条；来源：${[...new Set(links.flatMap((e) => e.evidence.map((v) => v.source)))].join("、") || "暂无"}。\n风险判断：${current.risk ? "存在风险标记，尚需验证具体漏洞。" : "目前没有风险标记，不能据此判断安全。"}\n体检进度：${jobLabels[job.status]}。本地解读基于当前已记录信息。`;
      },
      actions: [
        {
          id: "topology.layout",
          matches: (text) => /布局/.test(text),
          run: () => {
            setLayoutMode((m) => (m === "subnet" ? "hierarchy" : "subnet"));
            return "已切换自动布局。连接仍来自观测证据。";
          },
        },
        {
          id: "topology.discover",
          matches: (text) => /扫描|发现/.test(text),
          run: () => {
            context.navigate("topology");
            startScan();
            return "正在逐条呈现当前数据集中的资产，不会扫描真实网络。";
          },
        },
      ],
    },
  };
}
