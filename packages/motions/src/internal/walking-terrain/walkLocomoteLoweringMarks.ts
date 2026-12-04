import type { IWalkLocomoteSwingsSwing } from "../../compose/locomotion/IWalkLocomoteSwingsSwing";

/*
 * The contact events of a walk's swings: every toe-off and heel strike.
 * Parameter swings: The swings.
 * Returns: Their toe-offs and heel strikes.
 */
export function walkLocomoteLoweringMarks(
  swings: readonly IWalkLocomoteSwingsSwing[],
): number[] {
  return swings.flatMap((s: IWalkLocomoteSwingsSwing): number[] => [
    s.off,
    s.on,
  ]);
}
