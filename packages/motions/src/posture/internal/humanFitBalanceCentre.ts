import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineKinematics } from "@automovie/engine";

/*
 * The body's segmental centre in world metres.
 * Parameter body: The body and its physical profile.
 * Returns: The reader of the world metres from the resolved bones.
 */
export function prepareHumanFitBalanceCentre(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      body.massModel,
      bones,
    );
}
