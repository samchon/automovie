import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartWarpEffector,
  IAutoMovieMotionHumanPartWarpRoot,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWarp,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareWarpEffector } from "../../../../internal/motion-compiler/path/prepareWarpEffector";
import { prepareWarpRoot } from "../../../../internal/motion-compiler/path/prepareWarpRoot";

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
  /** Only the certified effector track through the last admitted action second. */
  export interface IPreparedPrefix extends IAutoMovieMotionHumanPreparedPart {
    /** The last admitted action second. */
    end: number;
  }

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
  ): IAutoMovieMotionHumanPartWarpRoot<Instant>;

  /**
   * Prepare the root warp now, over the parts an action's context carries
   * beneath it. Findings are addressed under `warpRoot`.
   *
   * @param context The occurrence's context, over the parts it warps.
   * @param props The phases, the target, the point, the window, the mode and
   *   the mask.
   * @returns The root's track and one for each carried limb, or a refusal.
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;

  export function root<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | IAutoMovieMotionHumanPartWarpRoot<Instant>["props"],
    props?: IAutoMovieMotionHumanWarp.IRoot<Instant>,
  ):
    | IAutoMovieMotionHumanPartWarpRoot<Instant>
    | IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props === undefined)
      return {
        type: "warpRoot",
        props: first as IAutoMovieMotionHumanPartWarpRoot<Instant>["props"],
      };
    const { phases, ...rest } = props;
    return prepareWarpRoot(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      rest,
      "warpRoot",
    );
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
  ): IAutoMovieMotionHumanPartWarpEffector<Instant>;

  /**
   * Prepare the effector warp now, over the parts an action's context carries
   * beneath it. Findings are addressed under `warpEffector`.
   *
   * @param context The occurrence's context, over the parts it warps.
   * @param props The phases, the effector, the target, the window, the frame,
   *   the mode and the mask.
   * @returns The effector's limb track, or a refusal with the certified prefix
   *   when one exists.
   */
  export function effector<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
  ): ReturnType<typeof prepareWarpEffector<Instant>>;

  export function effector<Instant extends string>(
    first:
      | IAutoMovieMotionHumanActionContext
      | IAutoMovieMotionHumanPartWarpEffector<Instant>["props"],
    props?: IAutoMovieMotionHumanWarp.IEffector<Instant>,
  ):
    | IAutoMovieMotionHumanPartWarpEffector<Instant>
    | ReturnType<typeof prepareWarpEffector<Instant>> {
    if (props === undefined)
      return {
        type: "warpEffector",
        props: first as IAutoMovieMotionHumanPartWarpEffector<Instant>["props"],
      };
    const { phases, ...rest } = props;
    return prepareWarpEffector(
      first as IAutoMovieMotionHumanActionContext,
      phases,
      rest,
      "warpEffector",
    );
  }
}
