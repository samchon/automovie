import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseWatch } from "./ILooseWatch";

/** What one stretch of steps found near and the next one goes on with. No answer depends on it. */
export interface ILooseKnown {
  /** What held when it was found. For anything else it tells nothing. */
  span: ILooseSpan | null;

  /** What may meet, or `null` when nobody has searched it. */
  watch: ILooseWatch | null;

  /** Static dependencies and the last reduced system for the same span. */
  independent?: {
    readonly span: ILooseSpan;
    readonly leaves: readonly ILooseJoint[];
    readonly contacts: ReadonlySet<number>;
    reduced?: ILooseSpan;
  };
}
