import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorRunFixed } from "./IHumanQuadraticInteriorRunFixed";

/**
 * What an interior solve's run reads of its program: the program, its ends and
 * its fixed variables.
 */
export interface IHumanQuadraticInteriorRunScope {
  /**
   * The equilibrated program.
   */
  s: IHumanQuadraticBandScaled;
  /**
   * Whether an end is live.
   */
  live: Uint8Array;
  /**
   * Whether an end is soft.
   */
  soft: Uint8Array;
  /**
   * Whether an end is an equality's.
   */
  free: Uint8Array;
  /**
   * Each end's bound.
   */
  bound: Float64Array;
  /**
   * The complementarity pairs.
   */
  pairs: number;
  /**
   * The variables single hard equations fix, held at their values.
   */
  fixed: IHumanQuadraticInteriorRunFixed;
}
