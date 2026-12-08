import type { IAutoMovieMotionHumanWalkSteps } from "@automovie/interface";

import { WALK_POSTURE_PELVIS } from "../../locomotion/WALK_POSTURE_PELVIS";

/**
 * The pelvis's joint angles at a second, its stride phase and amount, degrees.
 */
export function preparePelvis(
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "phase" | "amount">,
): (
  t: number,
  phase?: number,
  amount?: number,
) => readonly [number, number, number] {
  return (
    t: number,
    phase: number = steps.phase(t),
    amount: number = steps.amount(t),
  ): readonly [number, number, number] => [
    0,
    WALK_POSTURE_PELVIS * Math.cos(2 * Math.PI * phase) * amount,
    WALK_POSTURE_PELVIS * Math.sin(2 * Math.PI * phase) * amount,
  ];
}
