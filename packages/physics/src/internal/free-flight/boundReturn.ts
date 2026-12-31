import type { IAutoMovieVector3 } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightSpan } from "./IFlightSpan";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";

/**
 * Check one span of a return to the starting height under changing forces.
 *
 * Up to the earliest admitted second the body must still be rising or above its begin. Between two readings a
 * parabola falls below their chord by at most the positive part of its acceleration times h² / 8. On the last
 * span a point below the starting height by the latest admitted second proves the return by continuity.
 * A near tangent or a flight that ends too soon may leave it open even with a small error of place.
 */
export function boundReturn(
  { way, from, to, apart }: IFlightSpan,
  start: Float64Array,
  up: IAutoMovieVector3,
  second: number,
  tolerance: number,
  last: number,
): boolean {
  if (!way.pull || tolerance <= 0) return false;
  const until: number = Math.min(to, upperSum(second, -tolerance));
  if (from >= until && to !== last) return true;
  const state: Float64Array = new Float64Array(STATE);
  const scale = (own: Float64Array, i: number): number => upperHypot3(own[i]!, own[i + 1]!, own[i + 2]!);
  const height = (): number =>
    up.x * (state[0]! - start[0]!) + up.y * (state[1]! - start[1]!) + up.z * (state[2]! - start[2]!);
  const rises = (): number => up.x * state[7]! + up.y * state[8]! + up.z * state[9]!;
  const room = (): number => upperSum(apart.place, upperProduct(SPARE, upperSum(scale(start, 0), scale(state, 0))));
  const speed = (): number => lowerSum(rises(), -upperSum(apart.speed, upperProduct(SPARE, scale(state, 7))));
  if (from < until) {
    way.read(from, state, "right");
    const first: number = lowerSum(height(), -room());
    const leaves: number = speed();
    way.read(until, state, "left");
    if (leaves <= 0 || speed() <= 0) {
      const h: number = upperSum(until, -from);
      const [x, y, z] = way.pull;
      const pull: number = upperSum(up.x * x + up.y * y + up.z * z, upperProduct(SPARE, upperHypot3(x, y, z)));
      const sag: number = upperProduct(upperProduct(h, h), Math.max(0, pull)) / 8;
      if (Math.min(first, lowerSum(height(), -room())) <= sag) return false;
    }
  }
  if (to !== last) return true;
  const after: number = Math.min(to, lowerSum(second, tolerance));
  if (after < from) return false;
  way.read(after, state, "left");
  return height() < -room();
}
