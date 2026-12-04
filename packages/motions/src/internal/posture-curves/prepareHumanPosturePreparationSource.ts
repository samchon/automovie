import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPosturePreparationObservation } from "./IHumanPosturePreparationObservation";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationSource } from "../../posture/internal/IHumanPosturePreparationSource";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Snapshot a placeable preparation's canonical source facts: its joints'
 * clinical values in order and its demanded bones.
 */
export function prepareHumanPosturePreparationSource(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  prepared: IHumanPosturePreparationPrepared,
) => IHumanPosturePreparationObservation | undefined {
  const bones = preparePoseBones(body, requested);
  return (
    prepared: IHumanPosturePreparationPrepared,
  ): IHumanPosturePreparationObservation | undefined => {
    const fixed: IHumanPosturePreparationSource = prepared.source;
    if (!fixed.placeable) return undefined;
    const pose: IAutoMoviePose = fixed.solved.pose;
    return {
      names: pose.joints.map((joint): AutoMovieHumanoidBone => joint.bone),
      values: pose.joints.flatMap((joint): (number | null)[] => [
        joint.flexion,
        joint.abduction,
        joint.twist,
      ]),
      bones: bones(pose),
    };
  };
}
