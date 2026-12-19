import type {
  IAutoMovieMotionHumanPartWarpEffector,
  IAutoMovieMotionHumanPartWarpRoot,
} from "@automovie/interface";

/**
 * Aligns an authored motion to a target that may move, so the whole movement or
 * one hand or foot lands where it must.
 *
 * Declare it after the operations it aligns. A `displace` warp spreads the
 * correction over the window, a `skew` warp over the distance travelled, so a
 * pause gains none, and a `scale` warp stretches the travel on each axis. The
 * mask weighs the axes.
 *
 * @see Witkin and Popović, "Motion Warping" (SIGGRAPH 1995), with the skew warp
 *   of Unreal Engine's Motion Warping and the weights of Unity's
 *   `MatchTargetWeightMask`.
 */
export namespace AutoMovieMotionHumanWarp {
  /**
   * Declare that the whole motion lands on a target, carried by its root.
   *
   * The root, or the named bone, meets the target at the landing instant. A hand
   * or a foot that a contact pins keeps its contact.
   *
   * @param props The target, the point, the window, the mode and the mask.
   * @returns The operation.
   */
  export function root<Instant extends string>(
    props: IAutoMovieMotionHumanPartWarpRoot<Instant>["props"],
  ): IAutoMovieMotionHumanPartWarpRoot<Instant> {
    return { type: "warpRoot", props };
  }

  /**
   * Declare that the path of one hand or foot lands on a target, such as a
   * catching hand on a ball off its line.
   *
   * Use `AutoMovieMotionHumanReach` for a reach from scratch, and {@link root}
   * to move the whole body.
   *
   * @param props The effector, the target, the window, the frame, the mode and
   *   the mask.
   * @returns The operation.
   */
  export function effector<Instant extends string>(
    props: IAutoMovieMotionHumanPartWarpEffector<Instant>["props"],
  ): IAutoMovieMotionHumanPartWarpEffector<Instant> {
    return { type: "warpEffector", props };
  }
}
