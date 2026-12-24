import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSystem } from "./ILooseSystem";

/** What holds between two known seconds. */
export interface ILooseSpan {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** The unknowns with the holds that act, without any touch. */
  readonly system: ILooseSystem;

  /**
   * The unknowns when these things push each other too. The same list asked twice in a row
   * gives the same system, and its order depends on the list alone.
   */
  readonly arrange: (couplings: readonly ILooseCoupling[]) => ILooseSystem;

  /** Every point and piece with every solid that it may meet. */
  readonly pairs: readonly ILoosePair[];

  /** Every solid of a rigid body with every solid that it may meet. */
  readonly meets: readonly ILooseMeet[];

  /** Lengths of the pieces at a second when a part gets another rest shape, else `null`. */
  readonly shape: ((second: number, lengths: Float64Array) => Float64Array) | null;
}
