import type { IInterval } from "./IInterval";
import { TURN } from "./TURN";

/** The nearest turn in an interval to the goal's periodic centre. */
export function nearestTurn([low, high]: IInterval, centre: number): number {
  const turn: number = Math.round(((low + high) / 2 - centre) / TURN);
  return Math.min(high, Math.max(low, centre + turn * TURN));
}
