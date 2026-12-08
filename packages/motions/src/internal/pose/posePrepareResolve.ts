import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";

/**
 * Resolve a posture into the pose it shows: the root placed and turned, every
 * set joint clamped to the rig's range of motion, then each limb goal fitted
 * by the closed-form two-bone fit on its bend hint, legs before arms, and
 * each digit goal from the hand its arm placed.
 */
export function posePrepareResolve(
  context: IAutoMovieMotionHumanActionContext,
  base: (IAutoMoviePose) | undefined,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose =>
    resolve(posture, { base }).pose;
}
