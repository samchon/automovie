import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

import { HUMAN_ARM_OBSTACLE_BONES_TRUNK } from "../../internal/arm-clearance/obstacles/HUMAN_ARM_OBSTACLE_BONES_TRUNK";

/*
 * Bone frames whose colliders the forearm clearance reads: the trunk and both
 * whole legs, the segments the tangle audit reads an arm against, plus each
 * already placed arm's three segments. The four subsets are built once and
 * shared, so the tangle audit may key its own reads by the returned set.
 */
export function readHumanArmObstacleBones(
  arms: readonly AutoMovieHumanSide[] = [],
): readonly AutoMovieHumanoidBone[] {
  const left: boolean = arms.some((side): boolean => side === "left");
  const right: boolean = arms.some((side): boolean => side === "right");
  return left ? (right ? WITH_BOTH : WITH_LEFT) : right ? WITH_RIGHT : BODY;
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
const BODY: readonly AutoMovieHumanoidBone[] = [
  ...HUMAN_ARM_OBSTACLE_BONES_TRUNK,
  ...LEGS,
];

const WITH_LEFT: readonly AutoMovieHumanoidBone[] = [...BODY, ...LEFT_ARM];

const WITH_RIGHT: readonly AutoMovieHumanoidBone[] = [...BODY, ...RIGHT_ARM];

const WITH_BOTH: readonly AutoMovieHumanoidBone[] = [
  ...BODY,
  ...LEFT_ARM,
  ...RIGHT_ARM,
];
