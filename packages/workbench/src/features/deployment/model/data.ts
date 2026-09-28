import domain from "../../../../../domain/deployment.mjs";
import type { Asset, Deployment, Edge, Template } from "../../../types";
export const templates = domain.templates as Template[];
export const deployable = (n: Asset | undefined) => domain.deployable(n);
export const validateDraft = (
  d: Deployment,
  n: Asset | undefined,
  all: Deployment[],
): string | null => domain.validateDraft(d, n, all);
export const recommend = (
  nodes: Asset[],
  edges: Edge[],
  all: Deployment[],
): { id: string; reason: string }[] =>
  domain.recommendations(nodes, edges, all);
