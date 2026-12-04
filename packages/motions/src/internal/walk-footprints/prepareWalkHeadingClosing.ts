import { WALK_HEADING_CLOSING } from "./WALK_HEADING_CLOSING";

/**
 * Counts footfalls for the closing turn's limit in degrees per step.
 *
 * The footfalls a walk turns its arrival over: `CLOSING`, or, for an arrival
 * turned about further than `CLOSING` step turns carry, as many step turns as
 * it needs, the extra ones taken in place at the arrival, so no footfall
 * turns further from the one before than a step turn and the feet never cross
 * (a step turn, Hase and Stein 1999).
 *
 * @param stepTurn The most one footfall turns from the one before, degrees.
 * @returns The footfalls, at least `CLOSING`, by the arrival's heading less the
 * way in, degrees.
 */
export function prepareWalkHeadingClosing(
  stepTurn: number,
): (turn: number) => number {
  return (turn: number): number =>
    Math.max(WALK_HEADING_CLOSING, Math.ceil(Math.abs(turn) / stepTurn));
}
