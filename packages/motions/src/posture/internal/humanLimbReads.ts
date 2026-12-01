import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionPlanting,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanLimbReads,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { readHumanArmObstacleBones } from "./readHumanArmObstacleBones";

/*
 * What each limb's fit reads of a pose, read once off the rig: per limb and per
 * whether the other arm is already placed (an arm's obstacles include it then),
 * the bones whose records a fit's reduced pose keeps (`HumanLimbView.of`: the
 * obstacles, the limb's own bones and every ancestor of them) and the bone
 * demand of its authored read (the obstacles, the chain's effector and its
 * root's parent: `fitHumanLimb`'s source read), for a goal attached to no bone.
 * Both are functions of the rig and the limb alone; a fit whose goal is
 * attached adds that bone to its own copies.
 * Parameter skeleton: The rig.
 * Parameter resolution: Its FK producer, which prepares the bound demands.
 * Parameter chains: Its limbs' chain constants (`IHumanBody.chains`), for each
 * chain's root's parent.
 * Returns: The reads, by limb, then by `0` (the other arm not placed) and `1`
 * (placed); a leg's two are alike.
 */
export function humanLimbReads(
  skeleton: IAutoMovieSkeleton,
  resolution: IAutoMovieSkeletonPoseResolution.IRig,
  chains: Readonly<
    Partial<
      Record<AutoMovieHumanLimb, AutoMovieEngineMotionPlanting.IChainConstants>
    >
  >,
): IAutoMovieMotionHumanLimbReads.IReads {
  const parents: (AutoMovieHumanoidBone | null | undefined)[] =
    [];
  for (const bone of skeleton.bones as readonly IAutoMovieBone[])
    if (parents[AutoMovieEngineBoneIndex[bone.bone]] === undefined) parents[AutoMovieEngineBoneIndex[bone.bone]] = bone.parent;
  function read(
    limb: AutoMovieHumanLimb,
    placed: boolean,
  ): IAutoMovieMotionHumanLimbReads.IRead {
    const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
    const arm: boolean = limb.endsWith("Arm");
    const others: AutoMovieHumanSide[] = placed
      ? [side === "left" ? "right" : "left"]
      : [];
    const obstacles: HumanLimbReadsReadObstacles = arm
      ? readHumanArmObstacleBones(others)
      : [];

    // The view's bones: the obstacles and the limb's own, closed under
    // parents as `HumanLimbView.of` climbs them.
    const bones: AutoMovieHumanoidBone[] = obstacles.filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
);
    for (const part of arm
      ? (["UpperArm", "LowerArm", "Hand"] as const)
      : (["UpperLeg", "LowerLeg", "Foot", "Toes"] as const))
      if (!bones.includes(`${side}${part}`)) bones.push(`${side}${part}`);
    for (const bone of [...bones])
      for (
        let parent: AutoMovieHumanoidBone | null | undefined =
          parents[AutoMovieEngineBoneIndex[bone]];
        parent !== null && parent !== undefined && !bones.includes(parent);
        parent = parents[AutoMovieEngineBoneIndex[parent]]
      )
        if (!bones.includes(parent)) bones.push(parent);

    // The source read's bones: the obstacles, the effector, and the chain
    // root's parent where it has one.
    const requested: AutoMovieHumanoidBone[] = obstacles.filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
);
    if (!requested.includes(`${side}${arm ? "Hand" : "Foot"}`)) requested.push(`${side}${arm ? "Hand" : "Foot"}`);
    const constants: AutoMovieEngineMotionPlanting.IChainConstants | undefined =
      chains[limb];
    if (constants !== undefined && constants.parent !== null && !requested.includes(constants.parent)) requested.push(constants.parent);
    return { bones, requested, demand: resolution.prepareBones(requested) };
  }
  const limbs: readonly AutoMovieHumanLimb[] = [
    "leftArm",
    "rightArm",
    "leftLeg",
    "rightLeg",
  ];
  const out: Partial<
    Record<
      AutoMovieHumanLimb,
      readonly [
        IAutoMovieMotionHumanLimbReads.IRead,
        IAutoMovieMotionHumanLimbReads.IRead,
      ]
    >
  > = {};
  for (const limb of limbs) out[limb] = [read(limb, false), read(limb, true)];
  return out as IAutoMovieMotionHumanLimbReads.IReads;
}

/*
 * The alternatives of `HumanLimbReadsReadObstacles`'s site.
 */
type HumanLimbReadsReadObstacles =
  | readonly AutoMovieHumanoidBone[]
  | readonly AutoMovieHumanoidBone[];
