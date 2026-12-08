import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";
import { UP } from "../../reference-frames/UP";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

/**
 * The rotation that lays the wear socket on a region: the socket's `+Y` onto
 * the region's inward normal, and the wearable's front onto the body's forward.
 * A socket whose `+Y` runs within about 26 degrees of the wearable's `Z` (|z| >
 * 0.9, cos 26 degrees) takes `+Y` as its front and the world's up as the
 * target, since its `Z` is then too near the normal to name a front.
 */
export function alignment(
  wear: IAutoMovieAffordance,
): (
  at: IAutoMovieMotionHumanTrunk.IRegionResult,
  yaw: number,
) => IAutoMovieQuaternion {
  const into: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    wear.frame.rotation,
    UP,
  );
  const along: boolean = Math.abs(into.z) > 0.9;
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment({
      normal: into,
      forward: along ? UP : { x: 0, y: 0, z: 1 },
    });
  return (
    at: IAutoMovieMotionHumanTrunk.IRegionResult,
    yaw: number,
  ): IAutoMovieQuaternion =>
    align({
      normal: AutoMovieEngineVector3.scale(at.normal, -1),
      forward: along
        ? UP
        : prepareHumanFramePoint({ origin: ZERO, yaw })({
            x: 0,
            y: 0,
            z: 1,
          }),
    });
}
