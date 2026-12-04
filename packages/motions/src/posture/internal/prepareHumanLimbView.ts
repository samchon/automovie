import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import type { IHumanLimbView } from "./IHumanLimbView";

/*
 * The records a limb's fit reads of a pose: those of its chain, of the bone its
 * goal rides, of the bones whose colliders an arm keeps clear of and of a leg's
 * toes, with every ancestor of each.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Parameter seed: The bones whose last retained records the seed reader uses.
 * Returns: The reader, at the pose before the fit, its goal, attached or not,
 * and the arms already placed, whose colliders an arm's fit reads, of the
 * reduced pose and where its records lie in the whole one.
 */
export function prepareHumanLimbView(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  seed?: ISeedBones,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
) => IHumanLimbView {
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const arm: boolean = limb === "leftArm" || limb === "rightArm";

  // The bones whose frames or records the fit reads, closed under the
  // rig's parents: the obstacles of the other arm where it is placed and
  // the limb's own bones are the body's (`IHumanBody.reads`); a goal on a
  // bone adds it and the parents the body's set does not already hold,
  // climbed until one it holds.
  const [alone, beside]: IAutoMovieMotionHumanBody["reads"][AutoMovieHumanLimb] =
    body.reads[limb];
  const own: readonly boolean[] = byBone(alone.bones);
  const both: readonly boolean[] = byBone(beside.bones);
  const upper: number =
    seed === undefined ? -1 : AutoMovieEngineBoneIndex[seed.upper];
  const lower: number =
    seed === undefined ? -1 : AutoMovieEngineBoneIndex[seed.lower];
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
  ): IHumanLimbView => {
    const others: boolean =
      arm &&
      placed.some((other: AutoMovieHumanSide): boolean => other !== side);
    const kept: readonly boolean[] = others ? both : own;
    let additional: boolean[] | undefined;
    for (
      let bone: AutoMovieHumanoidBone | null | undefined = goal.on;
      bone !== null && bone !== undefined;
      bone = readHumanBone(body, bone)?.parent
    ) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      if (kept[index] === true || additional?.[index] === true) break;
      additional ??= [];
      additional[index] = true;
    }
    const joints: IAutoMovieJointPose[] = [];
    const at: number[] = [];
    let upperAt: number = -1;
    let lowerAt: number = -1;
    pose.joints.forEach((joint: IAutoMovieJointPose, index: number): void => {
      const bone: number = AutoMovieEngineBoneIndex[joint.bone];
      if (kept[bone] !== true && additional?.[bone] !== true) return;
      if (bone === upper) upperAt = joints.length;
      if (bone === lower) lowerAt = joints.length;
      joints.push(joint);
      at.push(index);
    });
    return {
      pose: { ...pose, joints },
      at,
      ...(seed === undefined ? {} : { seed: [upperAt, lowerAt] as const }),
    };
  };
}

function byBone(bones: readonly AutoMovieHumanoidBone[]): boolean[] {
  const out: boolean[] = [];
  for (const bone of bones) out[AutoMovieEngineBoneIndex[bone]] = true;
  return out;
}

interface ISeedBones {
  upper: AutoMovieHumanoidBone;
  lower: AutoMovieHumanoidBone;
}
