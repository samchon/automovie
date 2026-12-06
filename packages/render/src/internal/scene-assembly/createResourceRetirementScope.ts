import type { IResourceRetirementOutcome } from "./IResourceRetirementOutcome";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";

/** An open retirement scope that owns nothing yet. */
export function createResourceRetirementScope(): IResourceRetirementScope {
  return {
    closed: false,
    closing: undefined,
    owned: new Map<object, () => Promise<void>>(),
    entries: new Map<() => Promise<void>, Promise<IResourceRetirementOutcome>>(),
  };
}
