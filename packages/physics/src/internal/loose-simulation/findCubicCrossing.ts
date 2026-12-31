import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ILooseMotion } from "./ILooseMotion";
import { upperLooseTravel } from "./upperLooseTravel";

/**
 * First share of a step for which a separating plane is still missing.
 *
 * The displacement between arbitrary points of two features is a convex
 * combination of their vertex differences. On any fixed
 * axis each difference projects to a cubic. A lower bound on each of
 * its four Bernstein controls therefore suffices for the entire step.
 * The closest points merely suggest axes. Their accuracy cannot certify
 * a separation. An open interval goes to the step's usual impact search.
 */
export function findCubicCrossing(
  points: readonly number[],
  own: number,
  before: Float64Array,
  after: Float64Array,
  motion: ILooseMotion,
  near: number,
  time: number,
  direction: (places: Float64Array) => readonly [number, number, number],
  refine?: {
    readonly travel: number;
    readonly axis: (share: number) => readonly [number, number, number];
  },
): number | null {
  const { start, end, initial, final } = motion;
  const duration: number = upperSum(end, -start);
  const short: number = lowerSum(end, -start);
  function controls(up: readonly [number, number, number], from = 0, to = 1): number[] {
    if (up.some((value) => AutoMovieGeometryMath.overflowsBinary64(value))) return [0, 0, 0, 0];
    const required: number = upperProduct(near, upperHypot3(...up));
    const low: number[] = [Infinity, Infinity, Infinity, Infinity];
    for (let i: number = 0; i < own; ++i)
      for (let j: number = own; j < points.length; ++j) {
        const p: number = 3 * points[i];
        const q: number = 3 * points[j];
        const left: number = lowerSum(project(before, p, q, up), -required);
        const right: number = lowerSum(project(after, p, q, up), -required);
        const a = lowerSum(left, tangent(project(initial, p, q, up)));
        const b = lowerSum(right, tangent(project(final, q, p, up)));
        if (from === 0 && to === 1) {
          low[0] = Math.min(low[0], left);
          low[1] = Math.min(low[1], a);
          low[2] = Math.min(low[2], b);
          low[3] = Math.min(low[3], right);
        } else {
          // Restrict each difference before taking minima. For the cubic
          // blossom B the new controls are B(lll), B(llr), B(rrl), B(rrr).
          for (const t of [from, to]) {
            const ab = mix(left, a, t), bc = mix(a, b, t), cd = mix(b, right, t);
            const x = mix(ab, bc, t), y = mix(bc, cd, t);
            const k = t === from ? 0 : 2;
            low[k] = Math.min(low[k], mix(x, y, from));
            low[k + 1] = Math.min(low[k + 1], mix(x, y, to));
            if (low[k] <= 0 || low[k + 1] <= 0) return low;
          }
        }
      }
    return low;
  }
  function tangent(rate: number): number {
    const value: number = belowProduct(rate, rate < 0 ? duration : short);
    return value === 0 ? 0 : value === -Infinity ? -Infinity : AutoMovieGeometryMath.adjacentFloat64(value / 3, false);
  }
  const first = controls(direction(before));
  if (first.every(positive)) return null;
  const last = controls(direction(after));
  if (last.every(positive)) return null;
  // The time tolerance alone can span several cord diameters. The
  // relative velocity is quadratic with controls v0, 3 delta/h - v0 - v1,
  // v1. Use the largest control length over all cross-feature pairs to
  // locate the first open interval within the caller's travel allowance.
  let width: number = time;
  if (refine) {
    let speed: number = 0;
    for (let i: number = 0; i < own; ++i)
      for (let j: number = own; j < points.length; ++j) {
        const p: number = 3 * points[i];
        const q: number = 3 * points[j];
        const middle = (axis: number): number => {
          const a = p + axis, b = q + axis;
          return 3 * ((after[a] - before[a]) - (after[b] - before[b])) / (end - start)
            - (initial[a] - initial[b]) - (final[a] - final[b]);
        };
        speed = Math.max(speed, upperLooseTravel(initial, p, initial, q),
          upperLooseTravel(final, p, final, q), upperHypot3(middle(0), middle(1), middle(2)));
      }
    if (speed > 0) width = Math.min(time, refine.travel / speed);
  }
  if (!(width > 0)) return 0;
  // Only the enclosure is subdivided. No new physical steps are taken.
  function search(left: number, right: number, x: number[], y: number[]): number | null {
    if (x.every(positive) || y.every(positive)) return null;
    const mid: number = (left + right) / 2;
    if (refine && controls(refine.axis(mid), left, right).every(positive)) return null;
    if ((!refine && x[0] <= 0 && y[0] <= 0) || mid === left || mid === right ||
      upperProduct(duration, right - left) <= width) return left;
    const [xl, xr] = split(x);
    const [yl, yr] = split(y);
    return search(left, mid, xl, yl) ?? search(mid, right, xr, yr);
  }
  return search(0, 1, first, last);
}

function positive(value: number): boolean {
  return value > 0;
}

/** Round a signed product down, including an underflow to signed zero. */
function belowProduct(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  const product: number = x * y;
  return product > -Number.MAX_VALUE && product < Infinity
    ? AutoMovieGeometryMath.adjacentFloat64(product, false)
    : -Infinity;
}

/** Subtract in world axes before projecting, including the sign of each component. */
function project(values: Float64Array, p: number, q: number, up: readonly number[]): number {
  let sum: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: number = values[p + axis];
    const y: number = values[q + axis];
    const low: number = up[axis] < 0 ? lowerSum(y, -x) : lowerSum(x, -y);
    sum = lowerSum(sum, belowProduct(Math.abs(up[axis]), low));
  }
  return sum;
}

/** Lower bound for (1 - t) x + t y on the unit interval. */
function mix(x: number, y: number, t: number): number {
  if (t === 0) return x;
  if (t === 1) return y;
  const u = x < 0 ? upperSum(1, -t) : lowerSum(1, -t);
  return lowerSum(belowProduct(u, x), belowProduct(t, y));
}

/** De Casteljau subdivision of lower controls at one half. */
function split([a, b, c, d]: number[]): [number[], number[]] {
  const ab = mean(a, b), bc = mean(b, c), cd = mean(c, d);
  const abc = mean(ab, bc), bcd = mean(bc, cd);
  const middle = mean(abc, bcd);
  return [[a, ab, abc, middle], [middle, bcd, cd, d]];
}

function mean(x: number, y: number): number {
  return lowerSum(belowProduct(x, 0.5), belowProduct(y, 0.5));
}
