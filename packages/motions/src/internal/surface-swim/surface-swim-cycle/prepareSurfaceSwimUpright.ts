import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";

/** The root of a treading body, its mouth above the plane. */
export function prepareSurfaceSwimUpright(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  water: number,
): IAutoMovieMotionHumanPrimitive["write"] {
  const mouth: number =
    prepareHumanTrunkRegion({ body, region: "mouth" })(entry).point.y -
    entry.root.y;
  const y: number = water + 0.05 - mouth;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    root: { ...posture.root, y },
  });
}
