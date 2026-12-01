import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_SHARES } from "./HUMAN_ARM_CLEARING_SHARES";

/*
 * The turn one key of a carry's clearing gives its arm: shoulder abduction
 * and elbow flexion, clinical degrees, the cleared arm's less the planned
 * arm's at the key's share. The fixed ends retain their angles.
 * Parameter input: The key's index in `HUMAN_ARM_CLEARING_SHARES`, the arm
 * the turn is solved on (`planned`) and the clearing of an arm at a share
 * (`clear`).
 * Returns: The abduction and flexion turns, degrees.
 */
export function solveHumanArmClearingTurn(
  input: ISolveHumanArmClearingTurnInput,
): readonly [number, number] {
  const shares: readonly number[] = HUMAN_ARM_CLEARING_SHARES;
  if (input.key <= 0 || input.key >= shares.length - 1) return [0, 0];
  const share: number = shares[input.key]!;
  const arm: IAutoMovieMotionHumanArmClearance.IArm = input.planned(share);
  const cleared: IAutoMovieMotionHumanArmClearance.IArm = input.clear(
    arm,
    share,
  );
  return [cleared.upper[1] - arm.upper[1], cleared.lower[0] - arm.lower[0]];
}

/*
 * One key, the arm its turn is solved on and the clearing of an arm at a
 * share.
 */
interface ISolveHumanArmClearingTurnInput {
  key: number;
  planned: (share: number) => IAutoMovieMotionHumanArmClearance.IArm;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    share: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
