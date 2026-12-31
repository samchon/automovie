import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import { standsWithin } from "./standsWithin";

/**
 * Find a translating frame in which the prescribed contact surfaces stand still.
 *
 * The linear term is removed from the incoming speeds and the played curves.
 * For the remaining c t² + d t³, bound the speed and acceleration separately.
 * A change of polynomial inside the interval can supply an unbounded impulse.
 */
export function responseFrame(
  { movers, carriers, solids, work }: ILooseCase,
  meets: readonly ILooseMeet[],
  from: number,
  to: number,
): ITranslation | null {
  let shared: IAutoMovieStagedCurve | undefined;
  let fixed = false;
  let selected = -1;
  const used = new Set<number>();
  for (const { b } of meets) if (solids[b].rigid < 0) used.add(carriers[b]);
  for (const i of used) {
    const carrier = movers[i];
    if (!carrier) return null;
    const { move, readFrame } = carrier;
    work?.debit("operations");
    if (readFrame || !standsWithin(move.attitude, from, to, "right")) return null;
    if (standsWithin(move.place, from, to, "right")) {
      fixed = true;
      continue;
    }
    const place = move.place;
    if (place.repeats) return null;
    if (place === shared) continue;
    const { times } = place;
    let low = 0;
    let high = times.length - 1;
    if (high <= 0 || times[0]! > from) return null;
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (times[middle]! <= from) low = middle;
      else high = middle;
    }
    if (times[high]! < to || (times[high] === to && (high + 1 < times.length || place.terminal))) return null;
    if (shared) {
      // A constant separation of the carriers supplies no power in
      // their common frame. Compare derivatives in the same time basis.
      if (shared.times[selected] !== times[low]) return null;
      for (let axis = 0; axis < 3; ++axis)
        for (let power = 1; power <= 3; ++power)
          if (shared.coefficients[4 * (3 * selected + axis) + power] !==
            place.coefficients[4 * (3 * low + axis) + power]) return null;
      continue;
    }
    selected = low;
    shared = place;
  }
  if (!shared) return { velocity: [0, 0, 0], speed: 0, acceleration: 0 };
  if (fixed) return null;
  const h: number = upperSum(to, -shared.times[selected]);
  const velocity: [number, number, number] = [0, 0, 0];
  let speed: number = 0, acceleration: number = 0;
  for (let axis = 0; axis < 3; ++axis) {
    const at: number = 4 * (3 * selected + axis);
    velocity[axis] = shared.coefficients[at + 1];
    const c: number = upperProduct(2, Math.abs(shared.coefficients[at + 2]));
    const d: number = upperProduct(h, Math.abs(shared.coefficients[at + 3]));
    speed = upperHypot3(speed, upperProduct(h, upperSum(c, upperProduct(3, d))), 0);
    acceleration = upperHypot3(acceleration, upperSum(c, upperProduct(6, d)), 0);
  }
  return { velocity, speed, acceleration };
}

interface ITranslation {
  /** Constant part of the support speed in world axes, metres per second. */
  readonly velocity: readonly [number, number, number];
  /** Remaining speed in metres per second. */
  readonly speed: number;
  /** Acceleration in metres per second squared. */
  readonly acceleration: number;
}
