import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";

import type { IFlightTime } from "./IFlightTime";
import { passStations } from "./passStations";

/**
 * Compare all stationary launch speeds and both sides of the target's knots.
 * Once the target stops at offset D, the speed grows after sqrt(2 |D| / |g|).
 * Between consecutive stations the speed is monotone. Intersect each such
 * interval with the stated speeds and keep the first connected range.
 */
export function slowestPass(
  target: IAutoMovieStagedCurve,
  begins: number,
  origin: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
  near: number,
  slow: number,
  fast: number,
): (IFlightTime & { readonly conflict?: number }) | null {
  const weight = AutoMovieGeometryVector3.length(gravity);
  if ((!weight && !slow) ||
      !AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(target, 0)) return null;
  const place = new Float64Array(3);
  const offset = (second: number, side: "left" | "right"): IAutoMovieVector3 => {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, second, side, place);
    return { x: place[0]! - origin.x, y: place[1]! - origin.y, z: place[2]! - origin.z };
  };
  const { times, repeats } = target;
  const stop = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, times.length - 1, (repeats?.count ?? 1) - 1);
  if (begins >= stop || AutoMovieGeometryVector3.length(offset(begins, "right")) <= near) return null;
  const held = AutoMovieGeometryVector3.length(offset(stop, "right"));
  const last = target.terminal ? Math.max(AutoMovieGeometryMath.adjacentFloat64(stop, true),
    begins + AutoMovieGeometryMath.adjacentFloat64(stop - begins, true)) : stop;
  // After the last crossing of the upper speed no launch qualifies.
  // With only a lower speed, all later launches qualify under gravity.
  // Without gravity the held target instead needs speed |D| / t.
  const limit = fast === Infinity ? slow : fast;
  const until = limit === 0 ? Math.sqrt(2 * held / weight) : weight > 0
    ? (limit + Math.sqrt(limit * limit + 2 * weight * held)) / weight : held / slow;
  const end = Math.max(last, begins + until);
  // A speed limit can put the last candidate past the binary64 time range.
  if (end === Infinity) return null;
  const speed = (t: number): number => {
    const way = offset(begins + t, "left");
    return AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(way, 1 / t), gravity, -t / 2),
    );
  };
  const border = (a: number, b: number, limit: number, rising: boolean): number => {
    for (;;) {
      const mid = a + (b - a) / 2;
      if (mid <= a || mid >= b) break;
      const value = speed(mid);
      if (value === limit) return mid;
      if ((value < limit) === rising) a = mid;
      else b = mid;
    }
    return a > 0 && Math.abs(speed(a) - limit) < Math.abs(speed(b) - limit) ? a : b;
  };
  let a = 0, left = Infinity;
  let least = Infinity, most = 0, prefers = 0, lowest = Infinity;
  let closest = 0, required = Infinity, miss = Infinity;
  for (const at of passStations(target, begins, end, { origin, gravity })) {
    const b = at - begins;
    if (b <= a) continue;
    const right = speed(b);
    const gap = Math.max(0, right - fast, slow - right);
    if (gap < miss || (gap === miss && right < required)) [miss, closest, required] = [gap, b, right];
    if (fast === Infinity && slow === 0) continue;
    // passStations emits the left knot and its next usable right second.
    // No intermediate target value exists across that pair.
    const adjacent = (time: number): number => Math.max(AutoMovieGeometryMath.adjacentFloat64(time, true),
      AutoMovieGeometryMath.adjacentFloat64(begins + time, true) - begins);
    if (a > 0 && b <= adjacent(a)) [a, left] = [b, right];
    if (Math.max(left, right) >= slow && Math.min(left, right) <= fast) {
      const rising = right > left;
      const from = left > fast ? border(a, b, fast, rising) : left < slow ? border(a, b, slow, rising) : a;
      const to = right > fast ? border(a, b, fast, rising) : right < slow ? border(a, b, slow, rising) : b;
      if (most > 0 && from > adjacent(most)) return { least, most, prefers, several: true };
      least = Math.min(least, from);
      most = Math.max(most, to);
      const candidate = rising ? from : to;
      const value = Math.max(slow, Math.min(left, right));
      if (value < lowest) [lowest, prefers] = [value, candidate];
    }
    [a, left] = [b, right];
  }
  if (most > 0) {
    if (fast === Infinity && weight > 0) {
      if (most < end - begins) return { least, most, prefers, several: true };
      most = Infinity;
    }
    return { least, most, prefers, several: false };
  }
  if (!closest) return null;
  if (fast === Infinity) return { least: 0, most: Infinity, prefers: closest, several: false };
  return {
    least: closest, most: closest, prefers: closest, several: false,
    ...(miss * closest > near && { conflict: required }),
  };
}
