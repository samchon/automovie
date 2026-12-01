import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_SHARES } from "./HUMAN_ARM_CLEARING_SHARES";

/*
 * The arm a carry's clearing trajectory (`prepareHumanArmClearing`) gives at
 * one share of the way, for a carry read once: only the two keys around the
 * share are cleared, and the arm is the one the prepared trajectory reads.
 * Parameter input: The arm before any clearing (`plain`), the arm the keys
 * are solved on (`planned`, `plain` when absent), the share asked for and the
 * clearing of an arm at a share (`clear`).
 * Returns: The arm's joint angles at the share.
 */
export function solveHumanArmClearingAt(
  input: ISolveHumanArmClearingAtInput,
): IAutoMovieMotionHumanArmClearance.IArm {
  const shares: readonly number[] = HUMAN_ARM_CLEARING_SHARES;
  const planned: (share: number) => IAutoMovieMotionHumanArmClearance.IArm =
    input.planned ?? input.plain;
  // A key's turn in shoulder abduction and elbow flexion, clinical degrees;
  // the fixed ends retain their angles.
  function turn(key: number): readonly [number, number] {
    if (key <= 0 || key >= shares.length - 1) return [0, 0];
    const arm: IAutoMovieMotionHumanArmClearance.IArm = planned(shares[key]!);
    const cleared: IAutoMovieMotionHumanArmClearance.IArm = input.clear(
      arm,
      shares[key]!,
    );
    return [cleared.upper[1] - arm.upper[1], cleared.lower[0] - arm.lower[0]];
  }
  const share: number = Math.min(1, Math.max(0, input.share));
  let before: number = 0;
  while (before < shares.length - 2 && shares[before + 1]! <= share) before++;
  const weight: number =
    (share - shares[before]!) / (shares[before + 1]! - shares[before]!);
  const a: readonly [number, number] = turn(before);
  const b: readonly [number, number] = weight === 0 ? a : turn(before + 1);
  const arm: IAutoMovieMotionHumanArmClearance.IArm = input.plain(input.share);
  return {
    upper: [
      arm.upper[0],
      arm.upper[1] + a[0] + (b[0] - a[0]) * weight,
      arm.upper[2],
    ],
    lower: [
      arm.lower[0] + a[1] + (b[1] - a[1]) * weight,
      arm.lower[1],
      arm.lower[2],
    ],
    hand: arm.hand,
  };
}

/*
 * The arm before any clearing, the arm the keys are solved on, the share
 * asked for and the clearing of an arm at a share.
 */
interface ISolveHumanArmClearingAtInput {
  plain: (share: number) => IAutoMovieMotionHumanArmClearance.IArm;
  planned?: (share: number) => IAutoMovieMotionHumanArmClearance.IArm;
  share: number;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    share: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
