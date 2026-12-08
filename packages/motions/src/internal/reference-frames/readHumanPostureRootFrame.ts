import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    position: AutoMovieEngineVector3.add(
      about,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(posture.root, about),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, heading),
    ),
  };
}
