import { SPARE } from "../free-flight/SPARE";
import type { ILagSum } from "./ILagSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import { carryLagError } from "./carryLagError";
import { measurePair } from "./measurePair";

/**
 * Carry the errors of all points over a time in which nothing that leads them moves and they are written as resting.
 *
 * They rest a little beside where they hang, which counts as if they hung there and the law had them hang elsewhere. What was left
 * of earlier errors goes on by the law.
 *
 * @param sum The errors at the begin, which become those at the end.
 * @param rates Radians per second at which each point comes back, in their order.
 * @param base Rest places of all points.
 * @param seconds Length of the time.
 * @param off Metres from where they hang, and metres per second, that count as rest on each axis.
 * @returns Greatest metres from the way of the law.
 */
export function carryLagStill(
  { ties, masses }: Pick<ILooseCase, "ties" | "masses">,
  { points }: Pick<ILooseLag, "points">,
  sum: ILagSum,
  rates: Float64Array,
  base: Float64Array,
  seconds: number,
  off: number,
): number {
  if (masses.length === 0) return 0;
  const rests: number = Math.sqrt(3) * off * (1 + SPARE);
  for (const { point } of ties) {
    sum.places[point] = rests;
    sum.speeds[point] = rests;
    sum.gains[point] = 0;
    sum.shifts[point] = rests;
  }
  let most: number = rests;
  for (const [number, { point, parent }] of points.entries()) {
    if (point === parent) continue;
    const wide: number = measurePair(base, point, parent);
    if (wide === 0) {
      for (const errors of [sum.places, sum.speeds, sum.gains, sum.shifts]) errors[point] = errors[parent]!;
      continue;
    }
    const rate: number = rates[number]!;
    if (rate === Infinity) return Infinity;
    // Its speed is taken as 0 meanwhile, and the place where it hangs jumps at both ends.
    const jumps: number = 2 * rate * rests;
    sum.quick[point]! += rests + jumps + Math.abs(rate - sum.rates[point]!) * sum.across[point]!;
    sum.rates[point] = rate;
    most = Math.max(most, carryLagError(sum, { point, parent }, {
      rate, seconds, wide, turn: 0, pull: 0, need: 0, off: 0, slip: 0, place: rests, speed: 0, drift: 0, jump: 0, out: 0,
      ends: 0, leaves: rests + jumps, nextEnds: 0,
    }));
  }
  // Between its ends the time is written with the speeds at them, which part from a rest by a quarter of the time at most.
  return (most + (seconds * rests) / 4) * (1 + SPARE);
}
