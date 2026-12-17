import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { declareHumanTargetFrame } from "../../../../internal/reference-frames/declareHumanTargetFrame";

/**
 * States where an action is directed, as a frame that follows what carries it.
 *
 * Most actions name an `IAutoMovieMotionFrameTarget` directly. Use these for a
 * target that a scene gives, or a place beside it on the same surface.
 *
 * @example
 *   // A point 2 cm up the surface from what the scene points at.
 *   const beside = AutoMovieMotionHumanFrame.surfacePatch({
 *     of: AutoMovieMotionHumanFrame.of({ target: params.target }),
 *     placement: { type: "offset", up: 0.02, out: 0 },
 *   });
 */
export namespace AutoMovieMotionHumanFrame {
  /**
   * State a scene's target as a frame: a person's region, a prop's site or a
   * point.
   *
   * @param props The target, and whether a point faces as the performer does.
   * @returns The frame.
   */
  export function of(
    props: IAutoMovieMotionHumanFrame.IOf,
  ): IAutoMovieMotionFrameTarget {
    const target: IAutoMovieMotionFrameTarget = declareHumanTargetFrame(
      props.target,
    );
    return props.facing === undefined
      ? target
      : { type: "between", a: target, b: target, axes: "root" };
  }

  /**
   * State a place in a surface's plane: an offset from its centre, or the point
   * of a disc nearest another frame. It keeps the surface's attitude.
   *
   * @param props The surface and the place on it.
   * @returns The frame.
   */
  export function surfacePatch(
    props: Omit<
      Extract<IAutoMovieMotionFrameTarget, { type: "surfacePatch" }>,
      "type"
    >,
  ): IAutoMovieMotionFrameTargetSurfacePatch<
    IAutoMovieMotionFrameTarget,
    IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre
  > {
    return { type: "surfacePatch", ...props };
  }
}
