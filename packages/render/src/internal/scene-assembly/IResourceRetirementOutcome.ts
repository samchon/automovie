import type { IResourceRetirementFailure } from "./IResourceRetirementFailure";
import type { IResourceRetirementSuccess } from "./IResourceRetirementSuccess";

/**
 * One retirement attempt's outcome: removed on success, kept with its cause on
 * failure.
 */
export type IResourceRetirementOutcome =
  | IResourceRetirementSuccess
  | IResourceRetirementFailure;
