import type { IResourceRetirementFailure } from "./IResourceRetirementFailure";
import type { IResourceRetirementOutcome } from "./IResourceRetirementOutcome";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import type { IResourceRetirementSuccess } from "./IResourceRetirementSuccess";

/**
 * Observe an idempotent retirement once while it is pending or failed.
 *
 * The attempt starts on the next microtask, and its rejection is observed at
 * once without being declared successful. Successful entries leave at the next
 * settlement; the supplied operation owns memoization if a caller registers a
 * completed operation again.
 */
export function trackScopedRetirement(
  scope: IResourceRetirementScope,
  retire: () => Promise<void>,
): void {
  if (scope.entries.has(retire)) return;
  const outcome: Promise<IResourceRetirementOutcome> = Promise.resolve()
    .then(retire)
    .then((): IResourceRetirementSuccess => ({ success: true }))
    .catch(
      (error: unknown): IResourceRetirementFailure => ({
        success: false,
        error,
      }),
    );
  scope.entries.set(retire, outcome);
}
