import { LayoutGrid } from "lucide-react";
import Topology2D from "../Topology";
import Topology3D from "../Topology3D";
import type { GraphDecorations, WorkspaceContext } from "./contracts";
import { emptyDecorations } from "./contracts";
export default function GraphPanel({
  context,
  decorations = emptyDecorations,
  editing = false,
  onSelect,
  onDrop = () => {},
  onInspectEdge,
}: {
  context: WorkspaceContext;
  decorations?: GraphDecorations;
  editing?: boolean;
  onSelect?: (id: string) => void;
  onDrop?: (id: string, kind: string) => void;
  onInspectEdge: () => void;
}) {
  const {
    topology,
    graphView,
    setGraphView,
    displayedSnapshot,
    openDetails,
    graphFooter,
  } = context;
  const {
    snapshot,
    geometry,
    count,
    selected,
    setSelected,
    setEdge,
    layoutMode,
    setLayoutMode,
    filter,
    setFilter,
    scanning,
  } = topology;
  const effectiveFilter =
    filter === "honey" && !decorations.acceptedDropTypes.length
      ? "all"
      : filter;
  const Topology = graphView === "2d" ? Topology2D : Topology3D;
  return (
    <section className="graph-panel">
      <div className="graph-toolbar">
        <div className="panel-title">
          <span className={"dot " + (editing ? "purple" : "blue")} />
          {editing ? "部署画布" : "实时网络拓扑"}
          <span className="subtle-label">{snapshot.label}</span>
        </div>
        <div className="graph-controls">
          <div className="graph-view-toggle" role="group" aria-label="拓扑维度">
            <button
              aria-pressed={graphView === "2d"}
              className={graphView === "2d" ? "active" : ""}
              onClick={() => setGraphView("2d")}
            >
              2D
            </button>
            <button
              aria-pressed={graphView === "3d"}
              className={graphView === "3d" ? "active" : ""}
              onClick={() => setGraphView("3d")}
            >
              3D
            </button>
          </div>
          <select
            aria-label="拓扑布局"
            value={layoutMode}
            onChange={(e) => setLayoutMode(e.target.value)}
          >
            <option value="subnet">分区布局</option>
            <option value="hierarchy">连接分层</option>
          </select>
          <select
            aria-label="筛选资产"
            value={effectiveFilter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">全部资产</option>
            <option value="risk">风险资产</option>
            {decorations.acceptedDropTypes.length > 0 && (
              <option value="honey">蜜点节点</option>
            )}
          </select>
          <button
            className="icon-button"
            title="切换自动布局"
            aria-label="切换自动布局"
            onClick={() =>
              setLayoutMode((m) => (m === "subnet" ? "hierarchy" : "subnet"))
            }
          >
            <LayoutGrid size={15} />
          </button>
        </div>
      </div>
      <Topology
        key={snapshot.label + layoutMode}
        snapshot={displayedSnapshot}
        geometry={geometry}
        count={editing ? snapshot.nodes.length : count}
        editing={editing}
        selected={selected}
        decorations={decorations}
        filter={effectiveFilter}
        onSelect={(id) => {
          setSelected(id);
          setEdge(null);
          openDetails();
          onSelect?.(id);
        }}
        onDrop={onDrop}
        onEdge={(edge) => {
          setEdge(edge);
          openDetails();
          onInspectEdge();
        }}
      />
      <div className="graph-footer">
        <span>
          <span className="dot green" />
          {scanning
            ? "按观测记录逐条呈现"
            : editing
              ? "配置预览 → 确认模拟部署"
              : graphFooter}
        </span>
        <span>
          {snapshot.edges.length} 条关系 · {snapshot.isolated.length} 台关系未知
        </span>
      </div>
    </section>
  );
}
