import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanFootSole } from "./prepareHumanFootSole";

/*
 * The height of a placed foot's lowest sole point, flat-toed (`sole`): the
 * point a swing's clearance is measured at, as gait measures the swinging
 * foot's clearance at its lowest point (Winter 1992).
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The reader of the least height of its sole's points, world metres,
 * from the foot's placement.
 */
export function prepareHumanFootLowest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  const sole = prepareHumanFootSole(body, side);
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    Math.min(
      ...sole(foot).map((point: IAutoMovieVector3): number => point.y),
    );
}
