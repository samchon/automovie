import type { IResourceRetirementScope } from "./IResourceRetirementScope";

/** Refuse preparation or publication after the resource owner was closed. */
export function requireResourceRetirementScopeOpen(
  scope: IResourceRetirementScope,
): void {
  if (scope.closed) throw new Error("This resource owner has been closed.");
}
