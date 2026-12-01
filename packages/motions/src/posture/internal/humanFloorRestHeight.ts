import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMoviePoseResolution } from "@automovie/interface";
import { prepareHumanFloorRest } from "./prepareHumanFloorRest";

/*
 * Prepare one unchanged body's reader of the root height that rests a
 * posture's trunk and limbs, as their joint angles hold them, on a level
 * support at zero: its limb goals are dropped, so a reach or a plant the
 * posture carries does not move what touches the floor.
 * Parameter body: The canonical body, unchanged for the owning plan.
 * Returns: A reader of a posture, its root height ignored, with the
 * optional exact FK source and same-body ROM projector borrowed from the
 * synchronous caller; the height in metres.
 */
export function humanFloorRestHeight(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  const rest: ReturnType<typeof prepareHumanFloorRest> =
    prepareHumanFloorRest(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): number => rest({ ...posture, limbs: {} }, resolution, projection).floor;
}
