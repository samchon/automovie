import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { trackScopedRetirement } from "./trackScopedRetirement";

/** Withdraw one registered resource; repeat requests do not repeat retirement. */
export function releaseScopedResource(
  scope: IResourceRetirementScope,
  resource: object,
): void {
  const retire: (() => Promise<void>) | undefined = scope.owned.get(resource);
  if (retire !== undefined) {
    scope.owned.delete(resource);
    trackScopedRetirement(scope, retire);
  }
}
