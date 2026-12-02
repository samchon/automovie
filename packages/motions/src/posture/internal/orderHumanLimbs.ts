import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * The order to fit a posture's limbs in: legs then arms, so an arm is chosen
 * beside thighs that already stand where the posture puts them
 * (`HumanArmClearance`), each limb after any limb whose bones its goal is
 * attached to (`on`), so an attachment reads that limb's solved frame (a palm
 * under the other elbow follows the other arm). A limb's bones are its chain,
 * its hand or foot, and the fingers or toes beyond them. Two limbs attached to
 * each other (crossed arms, each palm on the other arm) cannot be ordered and
 * are refused; a law that wants them solves the pair itself and attaches to a
 * shared bone such as the chest.
 * Parameter limbs: The posture's limb goals.
 * Returns: Every limb, in fitting order.
 * When two limbs' goals are attached to each other, naming
 * both.
 */
export function orderHumanLimbs(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  ownerOf: (bone: AutoMovieHumanoidBone) => number = owner,
): AutoMovieHumanLimb[] {
  // The limb each limb's goal rides, by the limbs' order.
  const after: number[] = OWNERS.map(({ limb }, k): number => {
    const on: AutoMovieHumanoidBone | undefined = limbs[limb]?.on;
    const first: number = on === undefined ? -1 : ownerOf(on);
    return first === k ? -1 : first;
  });
  after.forEach((first: number, k: number): void => {
    if (first !== -1 && after[first] === k)
      throw new Error(
        `The ${OWNERS[k]!.limb} and ${OWNERS[first]!.limb} goals are attached to each other and cannot be ordered`,
      );
  });
  // With at most one dependency per limb and no two-cycle, placing each limb
  // after its dependency in one pass is a topological order of four nodes.
  return OWNERS.reduce(
    (out: readonly number[], _, k): readonly number[] =>
      visited(after, out, k, 0),
    [],
  ).map((k: number): AutoMovieHumanLimb => OWNERS[k]!.limb);
}

/*
 * Prepare the fixed humanoid attachment groups before fitting current goals.
 */
export function prepareOrderHumanLimbs(): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => AutoMovieHumanLimb[] {
  const owners: number[] = [];
  for (const [bone, index] of Object.entries(AutoMovieEngineBoneIndex))
    owners[index] = owner(bone as AutoMovieHumanoidBone);
  function ownerOf(bone: AutoMovieHumanoidBone): number {
    return owners[AutoMovieEngineBoneIndex[bone]] ?? owner(bone);
  }
  return (limbs) => orderHumanLimbs(limbs, ownerOf);
}

/*
 * The order with a limb placed after the limb its goal rides.
 */
function visited(
  after: readonly number[],
  out: readonly number[],
  k: number,
  depth: number,
): readonly number[] {
  if (out.includes(k)) return out;
  if (depth > OWNERS.length)
    throw new Error("Limb goal attachments form a cycle");
  const first: number = after[k]!;
  return [...(first === -1 ? out : visited(after, out, first, depth + 1)), k];
}

/*
 * The limb a bone belongs to, by the limbs' order; -1 when it belongs to none.
 */
function owner(bone: AutoMovieHumanoidBone): number {
  return OWNERS.findIndex(({ bones }): boolean => bones.test(bone));
}

/*
 * The limbs, legs then arms, each with the names of its bones.
 */
const OWNERS: readonly { limb: AutoMovieHumanLimb; bones: RegExp }[] = [
  {
    limb: "leftLeg",
    bones: /^left.*(UpperLeg|LowerLeg|Foot|Toes|Hallux)/,
  },
  {
    limb: "rightLeg",
    bones: /^right.*(UpperLeg|LowerLeg|Foot|Toes|Hallux)/,
  },
  {
    limb: "leftArm",
    bones: /^left.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/,
  },
  {
    limb: "rightArm",
    bones: /^right.*(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/,
  },
];
