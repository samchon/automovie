import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPosturePreparationSource } from "../body-kinematics/IHumanPosturePreparationSource";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanPosturePreparationObservation } from "./IHumanPosturePreparationObservation";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";

/**
 * Snapshot a placeable preparation's canonical source facts: its joints'
 * clinical values in order and its demanded bones.
 */
export function prepareHumanPosturePreparationSource(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  prepared: IHumanPosturePreparationPrepared,
) => IHumanPosturePreparationObservation | undefined {
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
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
