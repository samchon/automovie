import { AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";
import type { HumanLimbJointOrder as JointOrder } from "../../internal/limb-chain-placement/HumanLimbJointOrder";
import { compareHumanLimbPair } from "../../internal/limb-chain-placement/compareHumanLimbPair";
import { humanLimbOrderKey as key } from "../../internal/limb-chain-placement/humanLimbOrderKey";
import { sortHumanLimbJoints as sorted } from "../../internal/limb-chain-placement/sortHumanLimbJoints";

/* Prepare the joint order of a binding's own rig records and their image. */
export function prepareCompareHumanLimbPair(
  bones: readonly AutoMovieHumanoidBone[],
): typeof compareHumanLimbPair {
  const originalOrder: JointOrder = prepareOrder(bones);
  const reflectedOrder: JointOrder = prepareOrder(
    bones.map((bone: AutoMovieHumanoidBone) => HumanArmMirror.opposite(bone)),
  );
  return (original, goals, image, reflected): number => {
    const a: string = key(original, goals, originalOrder);
    const b: string = key(image, reflected, reflectedOrder);
    return a <= b ? (a === b ? 0 : -1) : 1;
  };
}

/* Leg fits can append their joints in a different input order at each read. */
function prepareOrder(bones: readonly AutoMovieHumanoidBone[]): JointOrder {
  const names: AutoMovieHumanoidBone[] = [...bones].sort(
    AutoMovieEngineText.compareCodeUnits,
  );
  const ranks: ReadonlyMap<AutoMovieHumanoidBone, number> = new Map(
    names.map((bone, rank) => [bone, rank]),
  );
  if (ranks.size !== names.length) return sorted;
  return (joints): readonly IAutoMovieJointPose[] => {
    if (joints.length !== ranks.size) return sorted(joints);
    const ordered: IAutoMovieJointPose[] = [];
    for (const joint of joints) {
      const rank: number | undefined = ranks.get(joint.bone);
      if (rank === undefined || ordered[rank] !== undefined)
        return sorted(joints);
      ordered[rank] = joint;
    }
    return ordered;
  };
}
