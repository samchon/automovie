import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import { selectHumanCustody } from "./selectHumanCustody";

/*
 * A prop's custody in stages: its spans fix the seconds at which custody can
 * change, and what each of them and each interval between them hands a reader;
 * a second only finds its place among them.
 */
export function prepareHumanCustody<Value>(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  takeSocket: boolean,
  prepare: (custody: IHumanCustody) => Value,
): (seconds: number) => Value {
  const times: readonly number[] = grips
    .flatMap(({ from, to }): number[] => [from, to])
    .filter((seconds: number): boolean => Math.abs(seconds) !== Infinity)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (seconds: number, i: number, sorted: readonly number[]): boolean =>
        seconds !== sorted[i - 1],
    );
  function at(seconds: number): Value {
    return prepare(selectHumanCustody(grips, seconds, takeSocket));
  }
  // The interval before each second, and the second itself.
  const before: readonly Value[] = times.map(
    (seconds: number, i: number): Value =>
      at(i === 0 ? seconds - 1 : times[i - 1]! + (seconds - times[i - 1]!) / 2),
  );
  const on: readonly Value[] = times.map(at);
  const after: Value = at(times.length === 0 ? 0 : times.at(-1)! + 1);
  return (seconds: number): Value => {
    let low: number = 0;
    let high: number = times.length;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (times[middle]! < seconds) low = middle + 1;
      else high = middle;
    }
    if (low === times.length) return after;
    return times[low] === seconds ? on[low]! : before[low]!;
  };
}
