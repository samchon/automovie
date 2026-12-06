import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolve,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
} from "@automovie/interface";

import { preparePlaceHumanTargetGrid } from "../preparePlaceHumanTargetGrid";

/**
 * A place on a body, in shares and in metres.
 * @param body The body.
 * @param side The acting hand.
 * @param place The place, on any rung.
 * @returns Both readings.
 */
export function placeHumanResolve(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanTargetGrid.Place,
): IAutoMovieMotionHumanResolve.IPlace {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const shares: IAutoMovieMotionHumanTarget.IDefault =
    preparePlaceHumanTargetGrid(body, side)(place);
  return {
    shares,
    metres: {
      x: (shares.lateral ?? 0) * m.shoulderHalfWidth,
      y: shares.height * m.stature,
      z: shares.range * (m.upperArm + m.forearm),
    },
  };
}
