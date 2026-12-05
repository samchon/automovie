import { WALK_LOCOMOTE_LOWERING_TOLERANCE } from "./WALK_LOCOMOTE_LOWERING_TOLERANCE";

/**
 * The stance pitch's tolerance on a foot of a length, degrees: the turn that
 * moves the foot's far end by the lowering's millimetre (`TOLERANCE`), the
 * resolution the contact verdicts read.
 * Parameter foot: The foot's length, metres.
 * Returns: The tolerance, degrees.
 */
export function walkLocomoteLoweringPitchTolerance(foot: number): number {
  return (WALK_LOCOMOTE_LOWERING_TOLERANCE / foot) * (180 / Math.PI);
}
