import type { IResourceRetirementOutcome } from "./IResourceRetirementOutcome";

/**
 * The pending and failed retirements of one resource owner.
 *
 * Successful attempts leave `entries`; failed attempts keep their cause and
 * their resource-closing function, so uncertain ownership stays alive.
 */
export interface IResourceRetirementScope {
  /** Whether the owner refuses further preparation or publication. */
  closed: boolean;

  /** The one completion every close caller shares, once closing started. */
  closing: Promise<void> | undefined;

  /** Registered resources and the operation that retires each. */
  readonly owned: Map<object, () => Promise<void>>;

  /** Each observed retirement's outcome, while pending or failed. */
  readonly entries: Map<() => Promise<void>, Promise<IResourceRetirementOutcome>>;
}
