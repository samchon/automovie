import type { IImpactContact } from "./IImpactContact";
import type { IImpactPush } from "./IImpactPush";
import { STILL } from "./STILL";

/**
 * Sum the rounds of a body that is thrown to and fro between others without an end.
 *
 * What a round does grows with the speeds of approach that it finds and with nothing
 * else. So when a cycle of rounds has repeated all its pushes and the approach that
 * remains, both smaller by one ratio `r`, all later cycles do the same, and their sum is
 * that of a geometric series, `1 / (1 - r)` times the next cycle. At its end nothing
 * approaches.
 *
 * @param past Pushes and speeds at the begin of the last rounds, the present one last.
 * @param met The touches that approach at present.
 * @param scales Greatest term that entered each speed.
 * @returns Pushes and speeds at the end of the series, or `null` where no cycle repeats.
 */
export function sumRounds(
  past: readonly IImpactPush[],
  met: readonly IImpactContact[],
  scales: Float64Array,
): IImpactPush | null {
  const now: IImpactPush = past[past.length - 1];
  for (let length: number = 1; 2 * length < past.length; ++length) {
    const middle: IImpactPush = past[past.length - 1 - length];
    const first: IImpactPush = past[past.length - 1 - 2 * length];
    const [{ row }] = met;
    const ratio: number = now.speeds[row] / middle.speeds[row];
    if (!(ratio > 0 && ratio < 1)) continue;
    const near: number = STILL * (1 - ratio);
    const repeats: boolean = met.every(({ row: one }) =>
      Math.abs(now.speeds[one] - ratio * middle.speeds[one]) <= near * Math.abs(middle.speeds[one]))
      && scales.every((scale, one) =>
        Math.abs(now.speeds[one] - middle.speeds[one] - ratio * (middle.speeds[one] - first.speeds[one])) <= near * scale)
      && now.pushes.every((push, one) =>
        Math.abs(push - middle.pushes[one] - ratio * (middle.pushes[one] - first.pushes[one])) <= near * Math.abs(push));
    if (!repeats) continue;
    const rest: number = ratio / (1 - ratio);
    return {
      pushes: now.pushes.map(
        (push, one) => push + rest * (push - middle.pushes[one]),
      ),
      speeds: now.speeds.map(
        (speed, one) => speed + rest * (speed - middle.speeds[one]),
      ),
    };
  }
  return null;
}
