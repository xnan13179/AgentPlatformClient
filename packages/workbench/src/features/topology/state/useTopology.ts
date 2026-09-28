import { useEffect, useMemo, useState } from "react";
import type { Edge } from "../../../../../contracts/src/network";
import type { ObservationTopology } from "../../../../../contracts/src/server-run";
import { useStored } from "../../../task/state/storage";
import { infer, initial, layout } from "../model/data";

// Shared by topology and deployment; 2D/3D consume identical data and selection.
export function useTopology(
  taskId: string,
  observations?: ObservationTopology,
  collecting = false,
) {
  const [localSnapshot, setSnapshot] = useStored(taskId + ".snapshot", initial),
    [selected, setSelected] = useStored(taskId + ".selected", "web"),
    [edge, setEdge] = useState<Edge | null>(null),
    [localCount, setCount] = useStored(taskId + ".count", 0),
    [scanning, setScanning] = useState(() => localCount === 0),
    [layoutMode, setLayoutMode] = useStored(taskId + ".layoutMode", "subnet"),
    [filter, setFilter] = useStored(taskId + ".filter", "all");
  const observed = collecting || !!observations?.batches.length;
  const snapshot = useMemo(
    () =>
      !observed
        ? localSnapshot
        : infer(
            observations?.raw || {
              version: 1,
              assets: [],
              label: "服务端分批观测",
            },
          ),
    [observations, observed, localSnapshot],
  );
  const count = observed ? snapshot.nodes.length : localCount;
  const geometry = useMemo(
    () => layout(snapshot.nodes, snapshot.edges, layoutMode),
    [snapshot, layoutMode],
  );
  useEffect(() => {
    if (!scanning || observed) return;
    const t = setInterval(
      () => setCount((c) => Math.min(c + 1, snapshot.nodes.length)),
      480,
    );
    return () => clearInterval(t);
  }, [scanning, snapshot, observed]);
  useEffect(() => {
    if (count === snapshot.nodes.length) setScanning(false);
  }, [count, snapshot]);
  function startScan() {
    if (observed) return;
    if (scanning) {
      setScanning(false);
      return;
    }
    if (count === snapshot.nodes.length) setCount(0);
    setScanning(true);
  }
  return {
    snapshot,
    setSnapshot,
    selected,
    setSelected,
    edge: edge ? snapshot.edges.find((e) => e.id === edge.id) || null : null,
    setEdge,
    count,
    setCount,
    scanning: observed ? false : scanning,
    setScanning,
    layoutMode,
    setLayoutMode,
    filter,
    setFilter,
    geometry,
    startScan,
    observed,
  };
}
