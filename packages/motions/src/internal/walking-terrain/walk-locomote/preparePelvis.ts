import { WALK_POSTURE_PELVIS } from "../../locomotion/WALK_POSTURE_PELVIS";
import type { IWalkStepsPlanResult } from "../../walk-step-schedule/IWalkStepsPlanResult";

/**
 * The pelvis's joint angles at a second, its stride phase and amount, degrees.
 */
export function preparePelvis(
  steps: Pick<IWalkStepsPlanResult, "phase" | "amount" | "forward">,
  entered?: readonly [number, number, number],
  progress?: (t: number) => number,
): (
  t: number,
  phase?: number,
  amount?: number,
) => readonly [number, number, number] {
  return (
    t: number,
    phase: number = steps.phase(t),
    amount: number = steps.amount(t),
  ): readonly [number, number, number] => {
    // At left heel strike (phase 1/4), advance the left hip. In this
    // +Z-facing rig a positive Y turn carries the left (+X) hip backward.
    const angle: number = 2 * Math.PI * phase;
    const amplitude: number = WALK_POSTURE_PELVIS * amount;
    const tilt: number = amplitude * Math.cos(angle);
    const twist: number = -amplitude *
      Math.sin(angle) *
      (steps.forward?.(t) ??
      1);
    if (entered === undefined || progress === undefined)
      return [0, tilt, twist];
    // The step law gathers from rest. During a moving cut the pelvis is
    // already turning, so the feet must be fitted under that entered frame.
    const remaining: number = 1 - progress(t);
    return [
      remaining * entered[0],
      tilt + remaining * entered[1],
      twist + remaining * entered[2],
    ];
  };
}
