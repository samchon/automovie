import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { blendHumanArmClearing } from "./blendHumanArmClearing";
import { solveHumanArmClearingTurn } from "./solveHumanArmClearingTurn";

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
  const planned: (share: number) => IAutoMovieMotionHumanArmClearance.IArm =
    input.planned ?? input.plain;
  return blendHumanArmClearing({
    arm: input.plain(input.share),
    share: input.share,
    turn: (key: number): readonly [number, number] =>
      solveHumanArmClearingTurn({ key, planned, clear: input.clear }),
  });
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
