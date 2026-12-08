import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { requireResourceRetirementScopeOpen } from "./requireResourceRetirementScopeOpen";
import { settleResourceRetirementScope } from "./settleResourceRetirementScope";

/**
 * Admit new allocation only after every prior retirement succeeded and the
 * owner is still open.
 */
export async function readyResourceRetirementScope(
  scope: IResourceRetirementScope,
): Promise<void> {
  requireResourceRetirementScopeOpen(scope);
  do {
    await settleResourceRetirementScope(scope);
  } while (scope.entries.size !== 0);
  requireResourceRetirementScopeOpen(scope);
}
