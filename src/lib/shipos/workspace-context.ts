import { AsyncLocalStorage } from "node:async_hooks";
export type Workspace = { tenant: string; role: string; demo: boolean; lease?: string };
const globals = globalThis as typeof globalThis & { shiposWorkspace?: AsyncLocalStorage<Workspace> };
export const workspaceContext = globals.shiposWorkspace ??= new AsyncLocalStorage<Workspace>();
export function currentWorkspace(): Workspace {
  const workspace = workspaceContext.getStore();
  if (!workspace) throw new Error("Missing workspace context");
  return workspace;
}
