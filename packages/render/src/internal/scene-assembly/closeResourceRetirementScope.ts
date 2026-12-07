import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { releaseScopedResource } from "./releaseScopedResource";
import { settleResourceRetirementScope } from "./settleResourceRetirementScope";

/**
 * Close every owned resource, including pending preparation, with one
 * completion that repeated callers share.
 */
export function closeResourceRetirementScope(
  scope: IResourceRetirementScope,
): Promise<void> {
  if (scope.closing === undefined) {
    scope.closed = true;
    for (const resource of scope.owned.keys())
      releaseScopedResource(scope, resource);
    scope.closing = settleResourceRetirementScope(scope);
  }
  return scope.closing;
}
