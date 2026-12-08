import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareFootballKick } from "../internal/football/prepareFootballKick";

/** Football action templates: standing instep kicks of a ball on the ground. */
export namespace AutoMovieMotionHumanFootball {
  /**
   * Kick the ball lying ahead of the support foot with the instep, from
   * standing.
   *
   * The kicking leg strikes (`AutoMovieMotionHumanReach.strike`): its instep
   * socket meets the back of the ball at the centre's height along the kick's
   * direction at `stroke`, the foot pointing down and a little forward, then
   * follows through half a shank's length along that line and returns by
   * `end`. The direction runs from the ball's centre to the target, level, or
   * along the performer's heading when there is no target. The support foot
   * stays planted (`AutoMovieMotionHumanBase.entered`). The instep meets the
   * ball at `footSpeed`; with `launch` the ball leaves at `stroke` at its
   * authored horizontal speed along the direction and its lift upward
   * (`AutoMovieMotionHumanCustody.strike`).
   *
   * Events: `ready` and `strokeStart` at 0.35 s, `stroke` (and the strike's
   * `contact`) at 0.45 s, `strokeEnd` at 0.6 s and `relax` at the end, 1.05 s;
   * provisional seconds, scaled by the manner. `stroke` is decisive.
   *
   * @param context The standing performer, the ball and the kick's `foot`
   *   (`right` when absent), `target`, `footSpeed` and `launch`.
   * @returns The prepared kick.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `ball`) for a
   *   ball that is no loose rigid sphere, `parameter` (axis `footSpeed` or
   *   `launch.speed`) for a speed that is not positive and (axis
   *   `launch.lift`) for a negative lift, and the strike's `reach` for a ball
   *   beyond the kicking leg.
   * @mechanics local the level kick direction from the ball's centre toward
   *   the target or along the heading, and the instep goal frame and launch
   *   velocity built on it; a level aimed frame target would carry both.
   */
  export function kickBall(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareFootballKick(context, context.params.foot ?? "right");
  }

  /**
   * Kick with the left instep, as `kickBall` with `foot` `left`.
   *
   * @param context The standing performer, the ball, `target`, `footSpeed`
   *   and `launch`.
   * @returns The prepared kick.
   * @throws {AutoMovieMotionHumanRefusal} As `kickBall`.
   * @mechanics local as `kickBall`: the level kick direction and the instep
   *   goal frame and launch velocity built on it.
   */
  export function kickLeft(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanKickBall.IParams, "foot">>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareFootballKick(context, "left");
  }

  /**
   * Kick with the right instep, as `kickBall` with `foot` `right`.
   *
   * @param context The standing performer, the ball, `target`, `footSpeed`
   *   and `launch`.
   * @returns The prepared kick.
   * @throws {AutoMovieMotionHumanRefusal} As `kickBall`.
   * @mechanics local as `kickBall`: the level kick direction and the instep
   *   goal frame and launch velocity built on it.
   */
  export function kickRight(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanKickBall.IParams, "foot">>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareFootballKick(context, "right");
  }
}
