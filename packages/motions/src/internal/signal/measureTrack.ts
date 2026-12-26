import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import type { ISignalTrack } from "./ISignalTrack";
import { readTable } from "./readTable";

/**
 * Sample keys of one table track, inserting an exact key at every second where the linear signal
 * between two samples crosses a table row so piecewise-linear segments follow the table faithfully.
 */
export function measureTrack(
  samples: AutoMovieMotionSignal.IMeasure["samples"],
  rows: AutoMovieMotionSignal.IMeasure.IRead["rows"],
): readonly ISignalTrack.IKey[] {
  const keys: ISignalTrack.IKey[] = [];
  const push = (second: number, value: number): void => {
    const last: ISignalTrack.IKey | undefined = keys[keys.length - 1];
    if (last !== undefined && last.second === second) return;
    keys.push({ second, value });
  };
  // The signal can reverse. Keep the first row at or above its current number,
  // and visit only the rows crossed on the way to the next sample.
  let next: number = 0;
  for (let i: number = 0; i < samples.length; ++i) {
    const { second: s0, number: n0 } = samples[i]!;
    while (next < rows.length && rows[next]!.number < n0) ++next;
    while (next > 0 && rows[next - 1]!.number >= n0) --next;
    push(s0, readTable(rows, n0, next));
    const following = samples[i + 1];
    if (following === undefined || following.second <= s0 || following.number === n0) continue;
    const { second: s1, number: n1 } = following;
    const direction: number = n1 > n0 ? 1 : -1;
    for (let r: number = direction > 0 ? next : next - 1; r >= 0 && r < rows.length; r += direction) {
      const row = rows[r]!;
      if (direction > 0 ? row.number >= n1 : row.number <= n1) break;
      if (row.number === n0) continue;
      const share: number = (row.number - n0) / (n1 - n0);
      push(s0 + share * (s1 - s0), row.value);
    }
  }
  return keys;
}
