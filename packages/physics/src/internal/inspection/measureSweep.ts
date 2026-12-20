import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieSweptCapsuleCollision as Sweep,
  IAutoMovieVector3,
} from "@automovie/interface";

// hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:70-128.
// For affine endpoint travel the speed at any point on a segment is
// bounded by the larger endpoint speed. Work in normalized seconds.
export function measureSweep(input: Sweep.IProps): Sweep.IResult {
  const { first, second, startSeconds, endSeconds, maxPenetration, maxIntervals } = input;
  let compared: number = 0;
  function defer(reason: Sweep.Deferral): Sweep.IResult {
    return { success: false, value: { type: "deferred", reason, compared }, errors: [{
      domain: "collision", severity: "error", path: "", kind: reason, value: compared,
      expected: "a resolved affine sweep within the interval budget",
      reason: "No complete separation certificate could be established.",
      fix: "Check endpoint motion, precision and the interval allocation.",
    }] };
  }
  if (!first || !second || !(endSeconds > startSeconds && first.radius > 0 && second.radius > 0 &&
      maxPenetration >= 0 && Number.isSafeInteger(maxIntervals)) ||
      ![startSeconds, endSeconds, maxPenetration, first.radius, second.radius].every(Number.isFinite))
    return defer("unsupported-motion");
  const basis = first.basis === "displayed" && second.basis === "displayed" ? "displayed" : "proxy";
  const travel = (s: Sweep.ISpan): number => Math.max(V.distance(s.a0, s.a1), V.distance(s.b0, s.b1));
  const u: number = travel(first);
  const v: number = travel(second);
  if (!Number.isFinite(u + v)) return defer("precision");
  const a = V.prepareLerp(first.a0, first.a1);
  const b = V.prepareLerp(first.b0, first.b1);
  const c = V.prepareLerp(second.a0, second.a1);
  const d = V.prepareLerp(second.b0, second.b1);
  const seconds = (t: number): number => (1 - t) * startSeconds + t * endSeconds;
  const stack: [number, number][] = [[0, 1]];
  while (stack.length) {
    if (compared >= maxIntervals) return defer("budget");
    ++compared;
    const [lo, hi] = stack.pop()!;
    const t: number = lo + (hi - lo) / 2;
    const closest: IAutoMovieClosestSegmentPoints = AutoMovieGeometryMath.closestPointsBetweenSegments(
      a(t), b(t), c(t), d(t));
    if (!Number.isFinite(closest.distance)) return defer("precision");
    const separation: number = closest.distance - first.radius - second.radius;
    if (separation < -maxPenetration) {
      const point: IAutoMovieVector3 = V.prepareLerp(closest.pointA, closest.pointB)(
        first.radius / (first.radius + second.radius));
      return { success: true, value: { type: basis === "proxy" ? "proxy" : "confirmed",
        seconds: seconds(t), startSeconds: seconds(lo), endSeconds: seconds(hi), separation, point, compared } };
    }
    const half: number = Math.max(t - lo, hi - t);
    const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [closest.distance], [-first.radius], [-second.radius], [maxPenetration], [-u, half], [-v, half],
    ]);
    if (sign === undefined) return defer("precision");
    if (sign >= 0) continue;
    if (t === lo || t === hi) return defer("precision");
    stack.push([t, hi], [lo, t]);
  }
  return { success: true, value: { type: "clear", basis, compared } };
}
