import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { poseBones } from "./poseBones";

/*
 * Observe a preparation's solve through FK without exposing its pose.
 */
export function humanPosturePreparationBones(
  prepared: IHumanPosturePreparationPrepared,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return poseBones(
    prepared.source.body,
    prepared.source.solved.pose,
    requested,
  );
}
