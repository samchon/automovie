import type { ILooseRule } from "./ILooseRule";

/** A solid of a rigid body and another solid that it may meet. */
export interface ILooseMeet {
  /** Number of a solid of a rigid body. */
  readonly a: number;

  /** Number of the other solid, led or not. */
  readonly b: number;

  /** What both do. */
  readonly rule: ILooseRule;
}
