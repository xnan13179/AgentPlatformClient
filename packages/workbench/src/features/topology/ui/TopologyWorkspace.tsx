import TopologyInventory from "./TopologyInventory";
import { Download, RotateCcw } from "lucide-react";
import type {
  GraphDecorations,
  WorkspaceContext,
} from "../../../workspace/contracts";
import GraphPanel from "../../../workspace/graph/GraphPanel";
import Metrics from "../../../workspace/Metrics";
import { sample } from "../model/data";
export default function TopologyWorkspace({
  context,
  resetData,
  decorations,
  onDeploy,
  setRightView,
}: {
  context: WorkspaceContext;
  resetData: (raw: unknown) => void;
  decorations: GraphDecorations;
  onDeploy?: (id: string) => void;
  setRightView: (view: string) => void;
}) {
  const { snapshot, count } = context.topology;
  const note = (
    <section className="observation-note">
      <div>
        <span className="dot blue" /> {context.sourceLabel} ·{" "}
        {snapshot.collectedAt}
      </div>
      <p>
        {snapshot.warnings.length
          ? `${snapshot.warnings.length} 项数据缺口：${snapshot.warnings.slice(0, 2).join("；")}`
          : "证据类型分别保留；同一网段不等于直接连接。"}
      </p>
      <div>
        <button onClick={() => resetData(sample)}>
          <RotateCcw size={13} />
          恢复样例
        </button>
        <button
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(sample, null, 2)], {
                type: "application/json",
              }),
            );
            a.download = "honeyagent-sample.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          <Download size={13} />
          样例 JSON
        </button>
        <a href="./data-format.md" download>
          数据格式
        </a>
      </div>
    </section>
  );
  return (
    <>
      <GraphPanel
        context={context}
        decorations={decorations}
        onInspectEdge={() => setRightView("details")}
      />
      <Metrics
        items={[
          ["发现资产", count, ""],
          [
            "网络分区",
            new Set(snapshot.nodes.slice(0, count).map((n) => n.subnet)).size,
            "",
          ],
          [
            "风险标记",
            snapshot.nodes.slice(0, count).filter((n) => n.risk).length,
            "amber",
          ],
          ...(onDeploy
            ? [
                [
                  "蜜点实例",
                  decorations.activeCount ?? decorations.markers.length,
                  "purple",
                ] as [string, number, string],
              ]
            : []),
        ]}
      />
      <TopologyInventory context={context} inspect={() => setRightView("details")} />
      {note}
    </>
  );
}
