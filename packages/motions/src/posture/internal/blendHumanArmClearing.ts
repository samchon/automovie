import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { HUMAN_ARM_CLEARING_SHARES } from "./HUMAN_ARM_CLEARING_SHARES";

/*
 * An arm before clearing, turned by its carry's clearing at a share of the
 * way: the turns of the two keys around the share
 * (`HUMAN_ARM_CLEARING_SHARES`) carried between them in proportion. The
 * share is clamped to [0, 1]; the later key is not read on a key itself.
 * Parameter input: The arm before clearing at the share (`arm`), the share
 * and the turn of a key by its index (`turn`).
 * Returns: The arm's joint angles, its upper arm's abduction and elbow's
 * flexion turned and the rest unchanged.
 */
export function blendHumanArmClearing(
  input: IBlendHumanArmClearingInput,
): IAutoMovieMotionHumanArmClearance.IArm {
  const shares: readonly number[] = HUMAN_ARM_CLEARING_SHARES;
  const share: number = Math.min(1, Math.max(0, input.share));
  let before: number = 0;
  while (before < shares.length - 2 && shares[before + 1]! <= share) before++;
  const weight: number =
    (share - shares[before]!) / (shares[before + 1]! - shares[before]!);
  const a: readonly [number, number] = input.turn(before);
  const b: readonly [number, number] =
    weight === 0 ? a : input.turn(before + 1);
  const arm: IAutoMovieMotionHumanArmClearance.IArm = input.arm;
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
 * The arm before clearing at a share, the share and a key's turn.
 */
interface IBlendHumanArmClearingInput {
  arm: IAutoMovieMotionHumanArmClearance.IArm;
  share: number;
  turn: (key: number) => readonly [number, number];
}
