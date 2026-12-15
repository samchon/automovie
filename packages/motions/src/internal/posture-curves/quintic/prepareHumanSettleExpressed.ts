import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { ZERO } from "../../reference-frames/ZERO";

/**
 * Carry the root and unattached limb goals between two frames.
 *
 * A bearer can pitch and roll. Compose the full heading after the frame
 * rotation, keeping bone-local goals in their original bone coordinates.
 */
export function prepareHumanSettleExpressed(
  posture: IAutoMovieMotionHumanPosture,
  origin: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY },
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const placed: ReturnType<typeof turnHumanPosture> = turnHumanPosture(posture);
  const { rotation: _turn, ...base } = posture;
  const carry = prepareCarryHumanPosture(origin)({
    ...base,
    root: placed.position,
    limbs: placed.limbs,
  });
  const heading: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.inverse(origin.rotation),
    placed.rotation,
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => {
    return {
      ...carry(frame),
      ...humanPostureHeadingAngles(
        AutoMovieCoreQuaternion.multiply(frame.rotation, heading),
      ),
    };
  };
}
