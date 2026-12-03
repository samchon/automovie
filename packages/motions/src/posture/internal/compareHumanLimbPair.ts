import { AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";

/*
 * Compare the original complete paired-arm key and then its complete image:
 * root, name-sorted clinical joint tuples, left goal, right goal. Complete
 * lowering and whole-array JSON observation preserve getter/toJSON keys, suffix
 * effects and representative choice for arbitrary public input.
 */
export function compareHumanLimbPair(
  original: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  image: IAutoMoviePose,
  reflected: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
): number {
  const a: string = key(original, goals);
  const b: string = key(image, reflected);
  return a <= b ? (a === b ? 0 : -1) : 1;
}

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

/*
 * Materialize every original array component before the complete left-to-right
 * JSON observation.
 */
function key(
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  ordered: JointOrder = sorted,
): string {
  return JSON.stringify([
    pose.root,
    ordered(pose.joints).map(
      (
        joint: IAutoMovieJointPose,
      ): readonly [
        IAutoMovieJointPose["bone"],
        number | null,
        number | null,
        number | null,
      ] => [
        joint.bone,
        joint.flexion ?? null,
        joint.abduction ?? null,
        joint.twist ?? null,
      ],
    ),
    goals.left,
    goals.right,
  ]);
}

type JointOrder = (
  joints: readonly IAutoMovieJointPose[],
) => readonly IAutoMovieJointPose[];

function sorted(joints: readonly IAutoMovieJointPose[]): IAutoMovieJointPose[] {
  return [...joints].sort(order);
}

/*
 * Original stable name-order comparator; duplicate names retain input order.
 */
function order(a: IAutoMovieJointPose, b: IAutoMovieJointPose): number {
  return AutoMovieEngineText.compareCodeUnits(a.bone, b.bone);
}
