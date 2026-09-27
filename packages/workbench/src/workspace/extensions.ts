// The only composition point allowed to import optional feature implementations.
import { useAttributionModule } from "../features/attribution/useModule";
import { useDeploymentModule } from "../features/deployment/useModule";
import type { WorkspaceContext, WorkspaceModule } from "./contracts";
export const extensionIds: readonly string[] = ["analysis", "deployment"];
export function useExtensions(context: WorkspaceContext): WorkspaceModule[] {
  const deployment = useDeploymentModule(context);
  const attribution = useAttributionModule(context);
  return [attribution, deployment];
}
