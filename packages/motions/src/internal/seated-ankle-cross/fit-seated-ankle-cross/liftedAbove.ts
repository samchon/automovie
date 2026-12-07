import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import type { ISeatedAnkleCrossLegPose } from "../ISeatedAnkleCrossLegPose";

export function* liftedAbove(
  end: ISeatedAnkleCrossLegPose,
  contactY: number,
  height: number,
  admits: (leg: ISeatedAnkleCrossLegPose) => boolean,
  ankleY: (leg: ISeatedAnkleCrossLegPose) => number,
): Generator<ISeatedAnkleCrossLegPose> {
  // Move over the carrying leg with the shin already in its landing
  // orientation. Try the first half-outline of lift, then the full outline
  // and the highest in-range point on the same hinge arc. Admit each path
  // separately with the exact swept bound.
  const origin = end.hip.flexion ?? 0;
  for (const sign of [1, -1]) {
    let highest = contactY;
    let highestPose: ISeatedAnkleCrossLegPose | undefined;
    let yielded: ISeatedAnkleCrossLegPose | undefined;
    let cleared = false;
    for (
      let amount = AutoMovieEngineHingedArmSwivel.STEP;
      amount <= 180;
      amount += AutoMovieEngineHingedArmSwivel.STEP
    ) {
      const over: ISeatedAnkleCrossLegPose = {
        ...end,
        hip: { ...end.hip, flexion: origin + sign * amount },
      };
      if (!admits(over)) break;
      const y = ankleY(over);
      if (y <= highest) break;
      highest = y;
      highestPose = over;
      if (
        !cleared &&
        y >= contactY + (yielded === undefined ? height / 2 : height)
      ) {
        yielded = over;
        cleared = y >= contactY + height;
        yield over;
      }
    }
    if (yielded !== undefined && highestPose !== undefined && highestPose !== yielded)
      yield highestPose;
  }
}
