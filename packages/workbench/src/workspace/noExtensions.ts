import type { WorkspaceContext, WorkspaceModule } from "./contracts";
export const extensionIds: readonly string[] = [];
export function useExtensions(_context: WorkspaceContext): WorkspaceModule[] {
  return [];
}
