import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { HUMAN_ARM_OBSTACLE_BONES_TRUNK } from "./HUMAN_ARM_OBSTACLE_BONES_TRUNK";

/*
 * Bone frames whose colliders the forearm clearance reads: the trunk and both
 * whole legs, the segments the tangle audit reads an arm against, plus each
 * already placed arm's three segments. The four subsets are built once and
 * shared, so the tangle audit may key its own reads by the returned set.
 */
export function readHumanArmObstacleBones(
  arms: readonly AutoMovieHumanSide[] = [],
): readonly AutoMovieHumanoidBone[] {
  let mask: number = 0;
  for (const side of arms) {
    if (side === "left") mask |= 1;
    else if (side === "right") mask |= 2;
  }
  return SETS[mask]!;
}

/*
 * Both legs' segments, whole: the tangle audit reads an arm against every
 * segment of the body, so a fit that clears only the thighs lays a hand's
 * digits in a shank or a foot the audit refuses.
 */
const LEGS: readonly AutoMovieHumanoidBone[] = [
  "leftUpperLeg",
  "rightUpperLeg",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
  "leftToes",
  "rightToes",
];

/*
 * The left arm's obstacle bones.
 */
const LEFT_ARM: readonly AutoMovieHumanoidBone[] = [
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
];

/*
 * The right arm's obstacle bones.
 */
const RIGHT_ARM: readonly AutoMovieHumanoidBone[] = [
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
];

/*
 * Four fixed membership subsets; actual placement retains profile order.
 */
// A Set, since the tangle audit's obstacle contract reads one.
const SETS: readonly (readonly AutoMovieHumanoidBone[])[] = Array.from(
  { length: 4 },
  (_: unknown, mask: number): readonly AutoMovieHumanoidBone[] =>
    [
      ...HUMAN_ARM_OBSTACLE_BONES_TRUNK,
      ...LEGS,
      ...((mask & 1) === 0 ? [] : LEFT_ARM),
      ...((mask & 2) === 0 ? [] : RIGHT_ARM),
    ].filter(
(value: AutoMovieHumanoidBone, at: number, list: readonly AutoMovieHumanoidBone[]): boolean => list.indexOf(value) === at,
),
);
