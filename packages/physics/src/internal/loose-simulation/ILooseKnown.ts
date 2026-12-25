import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseWatch } from "./ILooseWatch";

/** What one stretch of steps found near and the next one goes on with. No answer depends on it. */
export interface ILooseKnown {
  /** What held when it was found. For anything else it tells nothing. */
  span: ILooseSpan | null;

  /** What may meet, or `null` when nobody has searched it. */
  watch: ILooseWatch | null;
}
