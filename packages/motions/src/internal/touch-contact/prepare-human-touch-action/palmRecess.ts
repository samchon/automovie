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
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    palm.normal,
    -1,
  );
  let recess: number | undefined;
  for (const segment of body.colliders.segments) {
    if (segment.bone !== `${side}Hand`) continue;
    const pose = {
      position: segment.offset,
      rotation: segment.rotation,
    };
    for (const shape of segment.shapes) {
      const distance: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance>> =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(pose);
      const signed: (back: number) => number = (back: number): number => {
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          palm.point,
          palm.normal,
          -back,
        );
        return distance(point, point);
      };
      if (signed(0) <= 0) return 0;
      // Compute the exact dorsal support extent of this convex collider along
      // -palm.normal, then minimize the 1D convex signed distance over [0, far]
      // to obtain a guaranteed interior bracket regardless of wrist-origin offset.
      const dorsal: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape)(pose, inward);
      const far: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(palm.point, dorsal),
        palm.normal,
      );
      if (far <= 0) continue;
      const deepest: ReturnType<typeof AutoMovieEngineMath.bracketedMinimum> =
        AutoMovieEngineMath.bracketedMinimum(
          signed,
          0,
          far,
          AutoMovieEngineFilmTolerance.REFINEMENT,
        );
      if (deepest.value > 0) continue;
      const back: number = AutoMovieEngineMath.bracketedBisection(
        (t: number): boolean => signed(t) > 0,
        0,
        deepest.at,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      );
      const seated: number = back + Math.min(
        Math.max(0, deepest.at - back),
        2 * AutoMovieEngineFilmTolerance.REFINEMENT,
      );
      if (recess === undefined || seated < recess) recess = seated;
    }
  }
  return recess ?? 0;
}
