import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHeadShare } from "../../partner-contact/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { SURFACE_SWIM_CYCLE_CLEAR } from "../SURFACE_SWIM_CYCLE_CLEAR";
import { SURFACE_SWIM_CYCLE_ROLL } from "../SURFACE_SWIM_CYCLE_ROLL";
import { SURFACE_SWIM_CYCLE_TURN } from "../SURFACE_SWIM_CYCLE_TURN";
import { addSurfaceSwimAngles } from "./addSurfaceSwimAngles";

/**
 * The hips' depth: a chest's half depth, or as shallow as the breathing mouth
 * needs.
 */
export function surfaceSwimCrawlDepth(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  hipOffset: IAutoMovieVector3,
  turn: (angleDeg: number) => IAutoMovieQuaternion,
): number {
  const delta: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(2)(
    -SURFACE_SWIM_CYCLE_TURN * 1,
  );
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.root,
    hipOffset,
  );
  const rise: number =
    prepareHumanTrunkRegion({ body, region: "mouth" })({
      ...entry,
      pitch: 90,
      joints: {
        ...entry.joints,
        neck: addSurfaceSwimAngles(entry.joints.neck, delta.neck!),
        head: addSurfaceSwimAngles(entry.joints.head, delta.head!),
      },
      rotation: { about: hips, turn: turn(-SURFACE_SWIM_CYCLE_ROLL) },
    }).point.y - hips.y;
  return Math.min(body.measure.chestDepth / 2, rise - SURFACE_SWIM_CYCLE_CLEAR);
}
