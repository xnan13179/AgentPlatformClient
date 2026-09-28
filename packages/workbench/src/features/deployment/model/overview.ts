import type { Deployment, Snapshot, TemplateId } from "../../../types";
import { deployable, templates } from "./data";
import { catalogKinds } from "./catalog";

export function getDeploymentOverview(snapshot: Snapshot, instances: Deployment[]) {
  const eligibleHosts = snapshot.nodes.filter(deployable);
  const active = instances.filter((instance) => instance.status === "running");
  const activeHosts = new Set(active.map((instance) => instance.host));
  const byTemplate = [
    ...catalogKinds.map((kind) => ({ id: kind.id, name: kind.label, count: instances.filter((instance) => instance.catalogKind === kind.id).length })),
    ...templates.filter((template) => instances.some((instance) => !instance.catalogKind && instance.template === template.id)).map((template) => ({ id: template.id, name: `${template.name}（旧演示）`, count: instances.filter((instance) => !instance.catalogKind && instance.template === template.id).length })),
  ];
  const byStatus = {
    running: active.length,
    deploying: instances.filter((instance) => instance.status === "deploying").length,
    failed: instances.filter((instance) => instance.status === "failed").length,
  };
  const hostNames = new Map(snapshot.nodes.map((node) => [node.id, node.name]));
  return {
    eligibleHosts,
    activeHosts,
    byTemplate,
    byStatus,
    hostNames,
    coverage: eligibleHosts.length
      ? Math.round((eligibleHosts.filter((host) => activeHosts.has(host.id)).length / eligibleHosts.length) * 100)
      : 0,
    recent: [...instances].reverse(),
  };
}

export const deploymentStatusLabel: Record<Deployment["status"], string> = {
  draft: "草稿",
  deploying: "模拟启动中",
  running: "模拟运行中",
  failed: "需复核",
};

export const templateName = (id: TemplateId) =>
  templates.find((template) => template.id === id)?.name ?? id;
