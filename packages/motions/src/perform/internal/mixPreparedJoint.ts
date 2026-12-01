import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareBlendHumanJoint } from "../../posture/internal/prepareBlendHumanJoint";
import { writePreparedJoint } from "./writePreparedJoint";

/*
 * Write a joint part of the way from the angles beneath it, as the joint moves
 * and in the body's range; all the way at a weight of 1, the only weight of a
 * joint that is never mixed.
 */
export function prepareMixPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  mixes: boolean,
): (
  posture: IAutoMovieMotionHumanPosture,
  angles: readonly [number, number, number],
  weight: number,
) => IAutoMovieMotionHumanPosture {
  const blend: ReturnType<typeof prepareBlendHumanJoint> | undefined = mixes
    ? prepareBlendHumanJoint(body, [bone])
    : undefined;
  return (
    posture: IAutoMovieMotionHumanPosture,
    angles: readonly [number, number, number],
    weight: number,
  ): IAutoMovieMotionHumanPosture => {
    if (blend === undefined || weight === 1)
      return writePreparedJoint(
        posture,
        bone,
        angles[0],
        angles[1],
        angles[2],
      );
    const mixed: readonly [number, number, number] = blend(
      bone,
      posture.joints[bone] ?? [0, 0, 0],
      angles,
      weight,
    );
    const kept: IAutoMovieJointPose = body.projection.values(
      bone,
      mixed[0],
      mixed[1],
      mixed[2],
    );
    return writePreparedJoint(
      posture,
      bone,
      kept.flexion ?? 0,
      kept.abduction ?? 0,
      kept.twist ?? 0,
    );
  };
}
