import {
  AutoMovieCoreMotionBound,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePrepareChainConstants,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far the aim of a closed limb can turn, in its root joint's frame, while
 * the bent chain's line and the target's line stray from where a posture has
 * them by at most the given angles, radians. The aim is the shortest arc
 * between the two, which the evaluator's closing makes. Infinity where the
 * strays admit a half turn.
 */
export function prepareTurnHumanLimbAim(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  posture: IAutoMovieMotionHumanPosture,
  chainStray: number,
  targetStray: number,
) => number {
  const chain: IAutoMoviePrepareChainConstants.IConstants = body.chains[limb]!;
  const upper: AutoMovieHumanoidBone = chain.chain.upper;
  const lower: AutoMovieHumanoidBone = chain.chain.lower;
  const joint = (
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
  ): ReturnType<IAutoMovieMotionHumanBody["poseResolution"]["joint"]> =>
    body.poseResolution.joint({
      bone,
      flexion: posture.joints[bone]?.[0] ?? 0,
      abduction: posture.joints[bone]?.[1] ?? 0,
      twist: posture.joints[bone]?.[2] ?? 0,
    });
  return (
    posture: IAutoMovieMotionHumanPosture,
    chainStray: number,
    targetStray: number,
  ): number => {
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.add(
        chain.lowerOffset,
        AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.multiply(
            chain.lowerRotation,
            joint(posture, lower),
          ),
          chain.effectorOffset,
        ),
      ),
    );
    return (
      AutoMovieCoreMotionBound.shortestArcTurn(
        line,
        AutoMovieCoreQuaternion.rotateVector(joint(posture, upper), line),
        chainStray,
        targetStray,
      ) ?? Infinity
    );
  };
}
