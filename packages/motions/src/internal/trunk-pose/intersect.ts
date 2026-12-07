import type { IInterval } from "./IInterval";
import { TURN } from "./TURN";

/** Intersect the admitted hinges with each periodic copy of the wrist's arc. */
export function intersect(
  admitted: readonly IInterval[],
  centre: number,
  half: number,
): IInterval[] {
  const from: number = centre - half;
  const to: number = centre + half;
  return admitted.flatMap(([low, high]: IInterval): IInterval[] => {
    const first: number = Math.ceil((low - to) / TURN);
    const last: number = Math.floor((high - from) / TURN);
    const intervals: IInterval[] = [];
    for (let turn: number = first; turn <= last; ++turn)
      intervals.push([
        Math.max(low, from + turn * TURN),
        Math.min(high, to + turn * TURN),
      ]);
    return intervals;
  });
}
