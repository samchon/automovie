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
  for (let i: number = 0; i < samples.length; ++i) {
    const { second: s0, number: n0 } = samples[i]!;
    push(s0, readTable(rows, n0));
    if (i + 1 >= samples.length) continue;
    const { second: s1, number: n1 } = samples[i + 1]!;
    if (n0 === n1 || s1 <= s0) continue;
    if (n1 > n0) {
      for (let r: number = 0; r < rows.length; ++r) {
        const row = rows[r]!;
        if (row.number <= n0 || row.number >= n1) continue;
        const share: number = (row.number - n0) / (n1 - n0);
        push(s0 + share * (s1 - s0), row.value);
      }
    } else {
      for (let r: number = rows.length - 1; r >= 0; --r) {
        const row = rows[r]!;
        if (row.number >= n0 || row.number <= n1) continue;
        const share: number = (row.number - n0) / (n1 - n0);
        push(s0 + share * (s1 - s0), row.value);
      }
    }
  }
  return keys;
}
