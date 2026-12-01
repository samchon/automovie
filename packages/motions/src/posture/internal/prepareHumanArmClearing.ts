import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_SHARES } from "./HUMAN_ARM_CLEARING_SHARES";
import { blendHumanArmClearing } from "./blendHumanArmClearing";
import { solveHumanArmClearingTurn } from "./solveHumanArmClearingTurn";

/*
 * An arm on its way between two poses, kept clear along the way by one
 * trajectory: the clearing turn is solved once at the fixed shares of the
 * way (`HUMAN_ARM_CLEARING_SHARES`) and carried between two neighbouring ones
 * in proportion, and both ends, which hold the room they hold, take none.
 *
 * The room an arm lacks does not fall steadily as it is let out: a forearm
 * that leaves the flank meets the ridge between two shapes of the trunk a few
 * degrees farther out, so the least turn that clears it, solved afresh at
 * each instant, drops from beyond the ridge to before it between two
 * instants. A reach read 9 degrees of clearing at one share and 12 degrees a
 * two-hundredth earlier, a step of 32 mm at the wrist. Solved at fixed shares
 * and carried between them, the turn is a continuous function of the share
 * while the rest of the body holds still; between two keys the arm is as
 * clear as the proportion of two clear arms is.
 * Parameter input: The arm at a share of the way before any clearing
 * (`plain`); the arm the keys' turns are solved on (`planned`: the carry
 * toward a fixed arrival, so the trajectory is a constant of the carry;
 * `plain` when absent); and the clearing of an arm at a share (`clear`, which
 * returns it turned in its upper arm's abduction and its elbow's flexion
 * only).
 * Returns: The arm's joint angles at a share of the way.
 */
export function prepareHumanArmClearing(
  input: IPrepareHumanArmClearingInput,
): (share: number) => IAutoMovieMotionHumanArmClearance.IArm {
  const planned: (share: number) => IAutoMovieMotionHumanArmClearance.IArm =
    input.planned ?? input.plain;
  const turns: readonly (readonly [number, number])[] =
    HUMAN_ARM_CLEARING_SHARES.map(
      (_: number, key: number): readonly [number, number] =>
        solveHumanArmClearingTurn({ key, planned, clear: input.clear }),
    );
  const plain: (share: number) => IAutoMovieMotionHumanArmClearance.IArm =
    input.plain;
  return (share: number): IAutoMovieMotionHumanArmClearance.IArm =>
    blendHumanArmClearing({
      arm: plain(share),
      share,
      turn: (key: number): readonly [number, number] => turns[key]!,
    });
}

/*
 * The arm before any clearing, the arm the keys are solved on and the
 * clearing of an arm at a share.
 */
interface IPrepareHumanArmClearingInput {
  plain: (share: number) => IAutoMovieMotionHumanArmClearance.IArm;
  planned?: (share: number) => IAutoMovieMotionHumanArmClearance.IArm;
  clear: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    share: number,
  ) => IAutoMovieMotionHumanArmClearance.IArm;
}
