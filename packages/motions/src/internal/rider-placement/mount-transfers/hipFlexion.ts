import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { prepareHumanMountPushKnee } from "./prepareHumanMountPushKnee";

/**
 * A seated thigh's flexion off its pelvis, degrees: the two-link knee
 * (`HumanMountPush.knee`) read in the pelvis's sagittal plane, forward of its
 * downward axis.
 */
export function hipFlexion(
  body: IAutoMovieMotionHumanBody,
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  pole: IAutoMovieVector3,
  yaw: number,
  pitch: number,
): number {
  const knee: IAutoMovieVector3 | null = prepareHumanMountPushKnee(body)(
    hip,
    ankle,
    pole,
  );
  if (knee === null) return 0;
  const pelvis: IAutoMovieQuaternion = humanPostureHeading({
    yaw,
    pitch,
    roll: 0,
  });
  const thigh: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(knee, hip);
  return (
    Math.atan2(
      AutoMovieEngineVector3.dot(thigh, AutoMovieEngineQuaternion.rotateVector(pelvis, FORWARD)),
      -AutoMovieEngineVector3.dot(
        thigh,
        AutoMovieEngineQuaternion.rotateVector(pelvis, UP),
      ),
    ) / AutoMovieEngineQuaternion.DEG2RAD
  );
}
