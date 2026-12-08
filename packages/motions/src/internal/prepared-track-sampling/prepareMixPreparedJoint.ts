import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareBlendHumanJoint } from "../joint-interpolation/prepareBlendHumanJoint";

/**
 * A joint's angles part of the way from the angles beneath it, as the joint moves
 * and in the body's range; all the way at a weight of 1, the only weight of a
 * joint that is never mixed.
 */
export function prepareMixPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  mixes: boolean,
): (
  beneath: readonly [number, number, number] | undefined,
  angles: readonly [number, number, number],
  weight: number,
) => readonly [number, number, number] {
  if (!mixes)
    return (
      _beneath: readonly [number, number, number] | undefined,
      angles: readonly [number, number, number],
      _weight: number,
    ): readonly [number, number, number] => angles;
  let blend: ReturnType<ReturnType<typeof prepareBlendHumanJoint>> | undefined;
  return (
    beneath: readonly [number, number, number] | undefined,
    angles: readonly [number, number, number],
    weight: number,
  ): readonly [number, number, number] => {
    if (weight === 1) return angles;
    blend ??= prepareBlendHumanJoint(body)(bone);
    const mixed: readonly [number, number, number] = blend(
      beneath ?? [0, 0, 0],
      angles,
    )(weight);
    const kept: IAutoMovieJointPose = body.projection.values(
      bone,
      mixed[0],
      mixed[1],
      mixed[2],
    );
    return [kept.flexion ?? 0, kept.abduction ?? 0, kept.twist ?? 0];
  };
}
