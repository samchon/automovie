import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { requireResourceRetirementScopeOpen } from "./requireResourceRetirementScopeOpen";

/** Register a resource before asynchronous preparation can be interrupted. */
export function ownScopedResource(
  scope: IResourceRetirementScope,
  resource: object,
  retire: () => Promise<void>,
): void {
  requireResourceRetirementScopeOpen(scope);
  if (scope.owned.has(resource))
    throw new Error("This resource already has a retirement owner.");
  scope.owned.set(resource, retire);
}
