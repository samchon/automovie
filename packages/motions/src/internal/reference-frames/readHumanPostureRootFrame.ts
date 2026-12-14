import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/** Read the posture root in world space, including an authored whole-body turn. */
export function readHumanPostureRootFrame(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieRigidTransform {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  if (posture.rotation === undefined)
    return { position: posture.root, rotation: heading };
  const { about, turn } = posture.rotation;
  return {
    position: AutoMovieCoreVector3.add(
      about,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(posture.root, about),
      ),
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(turn, heading),
    ),
  };
}
