import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IGapCase } from "./IGapCase";
import type { IMovedFrame } from "./IMovedFrame";
import { boundCurveMotion } from "./boundCurveMotion";
import { readSize } from "./readSize";

type Range = readonly [least: number, greatest: number];

const UNKNOWN: Range = [-Infinity, Infinity];

/**
 * Enclose the signed pull in the order in which readTieWay evaluates it.
 *
 * Each coordinate can drift by the travel of the reference point plus its simultaneous
 * separation from the other point. The velocity uses acceleration in place of speed.
 * Intervals include the rounding of the frames at both readings. A segment that can
 * collapse has no known direction, so its radial speed can have either sign.
 */
export function boundTieRange(
  { length, stretch, damping, size }: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  { second, to, length: seconds }: IGapCase,
  points: readonly IMovedFrame[],
): Range {
  const value: Float64Array = new Float64Array(1);
  const rate: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(length, second, "right", value, rate);
  const motion: ReturnType<typeof boundCurveMotion> = boundCurveMotion(length, second, to);
  const own: Range = around(value[0]!, travel(motion.speed, motion.reach, seconds));
  if (own[0] <= 0 || own[1] === Infinity) return UNKNOWN;
  let way: Range = [0, 0];
  let speed: Range = [0, 0];
  let last: IMovedFrame = points[0]!;
  for (let k: number = 1; k < points.length; ++k) {
    const next: IMovedFrame = points[k]!;
    const place: number = upperSum(shift(last), shift(next));
    const drift: number = damping === 0 ? 0 : upperSum(slip(last), slip(next));
    if (place === Infinity || drift === Infinity) return UNKNOWN;
    let square: Range = [0, 0];
    let dot: Range = [0, 0];
    for (let axis: number = 0; axis < 3; ++axis) {
      const x: Range = difference(next.frame[axis]!, last.frame[axis]!, place);
      const high: number = Math.max(-x[0], x[1]);
      const low: number = Math.max(0, x[0], -x[1]);
      square = add(square, [down(low * low), up(high * high)]);
      if (damping !== 0)
        dot = add(dot, product(x, difference(next.frame[12 + axis]!, last.frame[12 + axis]!, drift)));
    }
    if (square[1] === Infinity) return UNKNOWN;
    const span: Range = [down(Math.sqrt(Math.max(0, square[0]))), up(Math.sqrt(square[1]))];
    way = add(way, span);
    if (damping !== 0) {
      // A subnormal squared length can lose up to half a unit in each square.
      // For a positive rounded sum this gives a norm ratio below two. Zero contributes no rate.
      const both: number = upperSum(last.moved.speed, next.moved.speed);
      const limit: number = upperSum(upperProduct(2, both), 8 * Math.sqrt(Number.MIN_VALUE));
      speed = add(speed, span[0] > 0 ? divide(dot, span) : [-limit, limit]);
    }
    last = next;
  }
  if (way[1] <= own[0]) return [0, 0];
  if (way[1] === Infinity) return UNKNOWN;
  const excess: Range = subtract(way, own);
  let tension: Range = product([stretch, stretch], divide(excess, own));
  if (damping !== 0) {
    const change: Range = around(rate[0]!, travel(motion.acceleration, motion.speed, seconds));
    const squared: Range = product(own, own);
    if (squared[0] <= 0 || squared[1] === Infinity) return UNKNOWN;
    const strainRate: Range = divide(subtract(product(speed, own), product(way, change)), squared);
    tension = add(tension, product([damping, damping], strainRate));
  }
  const pull: Range = [excess[0] > 0 ? Math.max(0, tension[0]) : 0, Math.max(0, tension[1])];
  if (size === null || pull[1] === 0) return pull;
  const scale: ReturnType<typeof boundCurveMotion> = boundCurveMotion(size, second, to);
  return product(pull, around(readSize(size, second), travel(scale.speed, scale.reach, seconds)));

  function shift({ moved, goes }: IMovedFrame): number {
    return upperSum(moved.place, travel(goes.speed, moved.reach, seconds));
  }

  function slip({ moved, goes }: IMovedFrame): number {
    const change: number = Math.min(upperProduct(goes.acceleration, seconds), 2 * goes.speed);
    return upperSum(upperSum(moved.drift, moved.slip), upperSum(change, upperProduct(4 * FRAME_BLUR, moved.speed)));
  }
}

function travel(speed: number, reach: number, seconds: number): number {
  return upperSum(upperProduct(speed, seconds), upperProduct(4 * FRAME_BLUR + SPARE, reach));
}

function around(value: number, radius: number): Range {
  return [lowerSum(value, -radius), upperSum(value, radius)];
}

function difference(a: number, b: number, radius: number): Range {
  return [lowerSum(lowerSum(a, -b), -radius), upperSum(upperSum(a, -b), radius)];
}

function add(a: Range, b: Range): Range {
  // An overflowing endpoint cannot be cancelled against another infinity.
  if (a[0] === Infinity || b[0] === Infinity || a[1] === -Infinity || b[1] === -Infinity) return UNKNOWN;
  return [lowerSum(a[0], b[0]), upperSum(a[1], b[1])];
}

function subtract(a: Range, b: Range): Range {
  return add(a, [-b[1], -b[0]]);
}

function product([a, b]: Range, [c, d]: Range): Range {
  // Do not multiply an unbounded endpoint by zero.
  if (Math.max(-a, b, -c, d) === Infinity) return UNKNOWN;
  return [down(Math.min(a * c, a * d, b * c, b * d)), up(Math.max(a * c, a * d, b * c, b * d))];
}

/** The denominator is strictly positive and bounded. */
function divide([a, b]: Range, [c, d]: Range): Range {
  return [down(a / (a < 0 ? c : d)), up(b / (b < 0 ? d : c))];
}

function down(value: number): number {
  return value === -Infinity ? value : value === Infinity ? Number.MAX_VALUE : AutoMovieGeometryMath.adjacentFloat64(value, false);
}

function up(value: number): number {
  return -down(-value);
}
