import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { AutoMovieHumanoidBone, IAutoMoviePoseResolution, IAutoMovieResolvedBone } from "@automovie/interface";
import { poseBones } from "./poseBones";
import { readHumanPoseResolution } from "./readHumanPoseResolution";

/*
 * Observe a preparation's solve through FK without exposing its pose.
 */
export function humanPosturePreparationBones(
  prepared: IHumanPosturePreparationPrepared,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
  source?: IAutoMoviePoseResolution.ISource,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return poseBones(
    prepared.source.body,
    prepared.source.solved.pose,
    readHumanPoseResolution(source),
    requested,
  );
}
