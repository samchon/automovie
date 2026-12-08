import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { FORWARD } from "../../reference-frames/FORWARD";

/**
 * The foot that leads off: the one in the air, else the one farther back along
 * the way, the right when they stand level.
 */
export function prepareTrailing(
  context: IAutoMovieMotionHumanActionContext,
): (yaw: number) => AutoMovieHumanSide {
  const feet: IAutoMovieMotionHumanEntryState["feet"] = context.entry.feet;
  if (!feet.left.planted) return (): AutoMovieHumanSide => "left";
  if (!feet.right.planted) return (): AutoMovieHumanSide => "right";
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    feet.right.ankle,
    feet.left.ankle,
  );
  return (yaw: number): AutoMovieHumanSide => {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
      FORWARD,
    );
    return AutoMovieEngineVector3.dot(apart, forward) > 0 ? "left" : "right";
  };
}
