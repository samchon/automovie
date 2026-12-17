import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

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

  /**
   * Whether the law admits a stance its hand reaches, refused with why not.
   * When present, the chooser offers only admitted stances, one after
   * another (`IChosen.next`), refuses with what the stances it tried broke
   * rather than giving the last tried, and searches no turn or step of an
   * unlowered body for a place below its reach (`beyondUpright`). Every
   * reaching stance is admitted, and the first given, when absent.
   */
  admit?(
    tested: Result,
  ): IAutoMovieResult<undefined, IAutoMovieMotionError, null>;

  /**
   * How near a staggered stance (`pickUpPosture.staggered`) must bring the
   * shoulder to the place the body turns toward, metres; none is tried when
   * absent.
   */
  stagger?: number;
}
