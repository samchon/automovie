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

import { readHumanArmObstacleBones } from "../../internal/arm-clearance/obstacles/readHumanArmObstacleBones";

/*
 * What each limb's fit reads of a pose, read once off the rig: per limb and per
 * whether the other arm is already placed (an arm's obstacles include it then),
 * the bones whose records a fit's reduced pose keeps (`prepareHumanLimbView`: the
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
  const bones: (IAutoMovieBone | undefined)[] = [];
  for (const bone of skeleton.bones)
    bones[AutoMovieEngineBoneIndex[bone.bone]] ??= bone;
  // A bone's ancestors, nearest first, each name resolved to its record once.
  function ancestors(name: AutoMovieHumanoidBone): AutoMovieHumanoidBone[] {
    const parent: AutoMovieHumanoidBone | null | undefined =
      bones[AutoMovieEngineBoneIndex[name]]?.parent;
    return parent === null || parent === undefined
      ? []
      : [parent, ...ancestors(parent)];
  }
  function read(
    obstacles: readonly AutoMovieHumanoidBone[],
    own: readonly AutoMovieHumanoidBone[],
    effector: AutoMovieHumanoidBone,
    constants: AutoMovieEngineMotionPlanting.IChainConstants | undefined,
  ): IAutoMovieMotionHumanLimbReads.IRead {
    // The view's bones: the obstacles and the limb's own, closed under
    // parents as `HumanLimbView.of` climbs them.
    const kept: AutoMovieHumanoidBone[] = [...obstacles, ...own];

    // The source read's bones: the obstacles, the effector, and the chain
    // root's parent where it has one.
    const requested: AutoMovieHumanoidBone[] = [
      ...obstacles,
      effector,
      ...(constants === undefined || constants.parent === null
        ? []
        : [constants.parent]),
    ].filter(first);
    return {
      bones: [...kept, ...kept.flatMap(ancestors)].filter(first),
      requested,
      demand: resolution.prepareBones(requested),
    };
  }
  function arm(
    other: AutoMovieHumanSide,
    own: readonly AutoMovieHumanoidBone[],
    hand: AutoMovieHumanoidBone,
    constants: AutoMovieEngineMotionPlanting.IChainConstants | undefined,
  ): readonly [
    IAutoMovieMotionHumanLimbReads.IRead,
    IAutoMovieMotionHumanLimbReads.IRead,
  ] {
    return [
      read(readHumanArmObstacleBones([]), own, hand, constants),
      read(readHumanArmObstacleBones([other]), own, hand, constants),
    ];
  }
  function leg(
    own: readonly AutoMovieHumanoidBone[],
    foot: AutoMovieHumanoidBone,
    constants: AutoMovieEngineMotionPlanting.IChainConstants | undefined,
  ): readonly [
    IAutoMovieMotionHumanLimbReads.IRead,
    IAutoMovieMotionHumanLimbReads.IRead,
  ] {
    return [read([], own, foot, constants), read([], own, foot, constants)];
  }
  return {
    leftArm: arm(
      "right",
      ["leftUpperArm", "leftLowerArm", "leftHand"],
      "leftHand",
      chains.leftArm,
    ),
    rightArm: arm(
      "left",
      ["rightUpperArm", "rightLowerArm", "rightHand"],
      "rightHand",
      chains.rightArm,
    ),
    leftLeg: leg(
      ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"],
      "leftFoot",
      chains.leftLeg,
    ),
    rightLeg: leg(
      ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"],
      "rightFoot",
      chains.rightLeg,
    ),
  };
}

/*
 * Whether a bone stands where its name first does.
 */
function first(
  bone: AutoMovieHumanoidBone,
  at: number,
  list: readonly AutoMovieHumanoidBone[],
): boolean {
  return list.indexOf(bone) === at;
}
