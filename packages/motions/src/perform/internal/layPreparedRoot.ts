import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareCarryPreparedFrame } from "./carryPreparedFrame";
import { prepareReadPreparedRotation } from "./readPreparedRotation";
import { prepareReadPreparedVector } from "./readPreparedVector";
import { prepareReadPreparedWeight } from "./readPreparedWeight";

/*
 * Place the posture's root, or move and turn it about its own place.
 */
export function prepareLayPreparedRoot(
  track: IAutoMovieMotionHumanPreparedRoot,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.position,
  );
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const carry: ReturnType<typeof prepareCarryPreparedFrame> =
    prepareCarryPreparedFrame(track.source);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const adds: boolean = track.blend === "add";
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieRigidTransform = {
      position: position(t),
      rotation: rotation(t),
    };
    const beneath: IAutoMovieQuaternion = humanPostureHeading(posture);
    const placed: IAutoMovieRigidTransform = adds
      ? {
          position: AutoMovieEngineVector3.add(posture.root, read.position),
          rotation: AutoMovieEngineQuaternion.multiply(read.rotation, beneath),
        }
      : carry(inputs, read);
    const whole: number = weight(t);
    const heading: Pick<
      IAutoMovieMotionHumanPosture,
      "yaw" | "pitch" | "roll"
    > = humanPostureHeadingAngles(
      whole === 1
        ? placed.rotation
        : AutoMovieEngineQuaternion.prepareSlerp(beneath, placed.rotation)(
            whole,
          ),
    );
    return {
      ...posture,
      root:
        whole === 1
          ? placed.position
          : AutoMovieEngineVector3.prepareLerp(posture.root, placed.position)(
              whole,
            ),
      yaw: heading.yaw,
      pitch: heading.pitch,
      roll: heading.roll,
    };
  };
}
