import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Distance from the hand's bearing plane back to the skin at the palm
 * centre, in metres. A plane meets the heel first. A point on a curved
 * body region needs the local surface under the centre of the palm.
 */
export function palmRecess(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const palm: IAutoMovieMotionHumanHand.IFrame =
    prepareOffset(body, side, "palm", "flat")();
  const depth: number = AutoMovieEngineVector3.dot(palm.point, palm.normal);
  let recess: number | undefined;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== `${side}Hand`) continue;
    for (const shape of segment.shapes) {
      const distance: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance>> = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)({
        position: segment.offset,
        rotation: segment.rotation,
      });
      const outside: (back: number) => boolean = (back: number): boolean => {
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          palm.point, palm.normal, -back,
        );
        return distance(point, point) > 0;
      };
      if (!outside(0)) return 0;
      if (depth <= 0 || outside(depth)) continue;
      const back: number = AutoMovieEngineMath.bracketedBisection(
        outside, 0, depth, AutoMovieEngineFilmTolerance.REFINEMENT,
      );
      if (recess === undefined || back < recess) recess = back;
    }
  }
  return recess ?? 0;
}
