import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "@automovie/engine";

/*
 * The body's segmental centre in world metres.
 * Parameter body: The body and its physical profile.
 * Parameter bones: The resolved bones.
 * Returns: World metres.
 */
export function humanFitBalanceCentre(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IAutoMovieVector3 {
  return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
    body.massModel,
    bones,
  );
}
