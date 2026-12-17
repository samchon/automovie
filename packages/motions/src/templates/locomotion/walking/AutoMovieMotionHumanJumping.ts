import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { performJump } from "../../../internal/jump/performJump";

/** Leaps from a stance or a walk onto a chosen spot. */
export namespace AutoMovieMotionHumanJumping {
  /**
   * Leap off one foot to a point and land on both feet.
   *
   * Cut into it from a stance or a walking stride. The body rises to stand after
   * the landing. Add a `rotation` for somersaults and twists that land feet
   * first. For a standing jump off both feet use `AutoMovieMotionHumanAerial`.
   *
   * The jump publishes `takeoff`, `apex`, `touchdown` and `settled`.
   *
   * @param context The landing point and its prop, the apex, the rotation and the
   *   manner.
   * @returns The prepared jump, decisive at `takeoff`.
   * @mechanics delegated
   */
  export function jump(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performJump(context);
  }
}
