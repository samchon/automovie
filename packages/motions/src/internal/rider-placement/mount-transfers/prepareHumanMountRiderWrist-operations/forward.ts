import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { FORWARD } from "../../../reference-frames/FORWARD";

/**
 * The rider's forward direction when the grip has yet to establish its finger
 * side.
 */
export function forward(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    humanPostureHeading(posture),
    FORWARD,
  );
}
