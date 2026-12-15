import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";
import type { ITested as IHumanReachStanceTested } from "./ITested";

/**
 * What a law's reach asks of the chooser.
 */
export interface IChoice<Result> {
  /**
   * The place the body is lowered toward, world metres.
   */
  lower: IAutoMovieVector3;

  /**
   * How near the shoulder must come to `lower` as the body is lowered, in
   * the order tried, metres; an undefined one is the lowering's own reach
   * (a palm laid on it, `pickUpPosture.lowered`).
   */
  nearer: readonly (number | undefined)[];

  /** Shoulder distances to try at the fitted wrist if the material point failed. */
  wristReaches?: readonly number[];

  /** The law's already evaluated entry stance. */
  entry: IHumanReachStanceTested<Result>;

  /** Evaluate a new stance once when its reach is needed. */
  probe(stance: IPickUpPostureStance, previous: Result): Result;

  /**
   * The place the body turns and steps toward from a stance, world metres.
   */
  toward(tested: Result): IAutoMovieVector3;

  /**
   * Whether the law's hand reaches what it must from a stance.
   */
  reaches(tested: Result): boolean;
}
