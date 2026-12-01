import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
} from "@automovie/interface";
import type { IHumanPosturePreparationObservation } from "./IHumanPosturePreparationObservation";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";

/*
 * Snapshot a placeable preparation's canonical source facts: its joints'
 * clinical values in order and its demanded bones.
 */
export function humanPosturePreparationSource(
  prepared: IHumanPosturePreparationPrepared,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
): IHumanPosturePreparationObservation | undefined {
  const fixed: IHumanPosturePreparationSource = prepared.source;
  if (!fixed.placeable) return undefined;
  const names: AutoMovieHumanoidBone[] = new Array<AutoMovieHumanoidBone>(
    fixed.solved.pose.joints.length,
  );
  const values: (number | null)[] = new Array<number | null>(
    3 * names.length,
  );
  for (let i: number = 0; i < names.length; ++i) {
    const joint: IAutoMoviePose["joints"][number] =
      fixed.solved.pose.joints[i]!;
    names[i] = joint.bone;
    values[3 * i] = joint.flexion;
    values[3 * i + 1] = joint.abduction;
    values[3 * i + 2] = joint.twist;
  }
  return {
    names,
    values,
    bones: fixed.body.poseResolution.resolveMap(
      fixed.solved.pose,
      requested,
    ),
  };
}
