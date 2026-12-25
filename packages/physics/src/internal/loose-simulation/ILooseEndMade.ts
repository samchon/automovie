import type { IFrameRule } from "../influence/IFrameRule";
import type { ILooseEnd } from "./ILooseEnd";

/** An end that a rule places from others. */
export interface ILooseEndMade {
  /** Number of the relation. */
  readonly statement: number;

  /** What it is placed from, in the order that the rule takes. */
  readonly members: readonly ILooseEndMade.IMember[];

  /** Places it, and tells the share of each. */
  readonly rule: IFrameRule;
}
export namespace ILooseEndMade {
  /** One of the others. */
  export interface IMember {
    /** The end. */
    readonly end: ILooseEnd;

    /** Its weight as it is stated, 0 for one that carries nothing. */
    readonly weight: number;
  }
}
