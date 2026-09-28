import { useEffect, useMemo, useRef } from "react";
import type {
  Deployment,
  HoneypointCatalogItem,
  Snapshot,
  TemplateId,
} from "../../../../../contracts/src/network";
import { createDraft } from "../../../../../domain/deployment.mjs";
import { useStored } from "../../../task/state/storage";
import { recommend, templates, validateDraft } from "../model/data";
const uid = () => crypto.randomUUID();
const stamp = () => new Date().toLocaleTimeString("zh-CN", { hour12: false });

// Client use-case state; presentation and graph dimension are deliberately absent.
export function useDeployment(
  taskId: string,
  snapshot: Snapshot,
  notify: (message: string) => void,
  persist = true,
) {
  const [instances, setInstances] = useStored<Deployment[]>(
      taskId + ".instances",
      [],
      (saved) =>
        saved.map((i) =>
          i.status === "deploying" ? { ...i, status: "failed" } : i,
        ),
      persist,
    ),
    [draft, setDraft] = useStored<Deployment | null>(taskId + ".draft", null, undefined, persist),
    [chosenTemplate, setChosenTemplate] = useStored<TemplateId>(
      taskId + ".chosenTemplate",
      "ssh",
      undefined,
      persist,
    ),
    [showRecommendations, setShowRecommendations] = useStored(
      taskId + ".showRecommendations",
      false,
      undefined,
      persist,
    ),
    [logs, setLogs] = useStored<string[]>(taskId + ".logs", [], undefined, persist);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const recommendations = useMemo(
    () => recommend(snapshot.nodes, snapshot.edges, instances),
    [snapshot, instances],
  );
  const draftAsset = snapshot.nodes.find((n) => n.id === draft?.host),
    draftError = draft ? validateDraft(draft, draftAsset, instances) : null;
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function chooseHost(id: string, t = chosenTemplate, catalogItem?: HoneypointCatalogItem) {
    try {
      const next = createDraft(
        snapshot.nodes.find((n) => n.id === id),
        t,
        instances,
        { id: uid(), createdAt: stamp() },
      ) as Deployment;
      setChosenTemplate(t);
      setDraft(catalogItem ? { ...next, catalogId: catalogItem.id, catalogName: catalogItem.name, catalogKind: catalogItem.kind } : next);
    } catch (error) {
      setDraft(null);
      notify(error instanceof Error ? error.message : String(error));
    }
  }
  function deploy() {
    if (!draft) return;
    const issue = validateDraft(draft, draftAsset, instances);
    if (issue) {
      notify(issue);
      return;
    }
    const d = { ...draft, status: "deploying" as const };
    setInstances((all) => [...all, d]);
    setDraft(null);
    setLogs((l) => [
      `${stamp()} 开始模拟部署 ${d.catalogName ?? templates.find((t) => t.id === d.template)!.name} → ${d.ip}:${d.port}`,
      ...l,
    ]);
    const timer = setTimeout(() => {
      setInstances((all) =>
        all.map((i) => (i.id === d.id ? { ...i, status: "running" } : i)),
      );
      setLogs((l) => [`${stamp()} ${d.ip}:${d.port} 模拟健康检查完成`, ...l]);
      notify("模拟部署完成，未在真实主机启动进程。");
    }, 1500);
    timers.current.push(timer);
  }
  function reconcile(next: Snapshot) {
    const valid = new Map(next.nodes.map((n) => [n.id, n.ip]));
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setDraft(null);
    setShowRecommendations(false);
    setInstances((all) =>
      all.map((i) =>
        valid.get(i.host) !== i.ip || i.status === "deploying"
          ? { ...i, status: "failed" }
          : i,
      ),
    );
    setLogs((all) => [
      `${stamp()} 资产数据已更新，已撤销草稿；失效目标及中断实例保留供复核。`,
      ...all,
    ]);
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setInstances([]);
    setDraft(null);
    setLogs([]);
    setShowRecommendations(false);
  }
  function remove(id: string) {
    setInstances((all) => all.filter((i) => i.id !== id));
  }
  return {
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
    chooseHost,
    deploy,
    reconcile,
    reset,
    remove,
  };
}
