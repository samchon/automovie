import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
  IAutoMovieSweptCapsuleCollision as Sweep,
} from "@automovie/interface";

import { certifySweepInterval } from "./certifySweepInterval";

export function measureSweep(input: Sweep.IProps): Sweep.IResult {
  const { first, second, startSeconds, endSeconds, maxPenetration, maxIntervals } = input;
  let compared: number = 0;
  function defer(reason: Sweep.Deferral): Sweep.IResult {
    return {
      success: false,
      value: { type: "deferred", reason, compared },
      errors: [
        {
          domain: "collision",
          severity: "error",
          path: "",
          kind: reason,
          value: compared,
          expected: "a resolved affine sweep within the interval budget",
          reason: "No complete separation certificate could be established.",
          fix: "Check endpoint motion, precision and the interval allocation.",
        },
      ],
    };
  }
  if (!first || !second || !(endSeconds > startSeconds && first.radius > 0 && second.radius > 0 &&
      maxPenetration >= 0 && Number.isSafeInteger(maxIntervals)) ||
      ![startSeconds, endSeconds, maxPenetration, first.radius, second.radius].every(Number.isFinite))
    return defer("unsupported-motion");
  const basis = first.basis === "displayed" && second.basis === "displayed"
    ? "displayed"
    : "proxy";
  if (![first, second].every((span) => [span.a0, span.a1, span.b0, span.b1].every(
    (point) => [point.x, point.y, point.z].every(Number.isFinite)))) return defer("unsupported-motion");
  const a = V.prepareLerp(first.a0, first.a1);
  const b = V.prepareLerp(first.b0, first.b1);
  const c = V.prepareLerp(second.a0, second.a1);
  const d = V.prepareLerp(second.b0, second.b1);
  const stack: [number, number][] = [[startSeconds, endSeconds]];
  while (stack.length) {
    if (compared >= maxIntervals) return defer("budget");
    ++compared;
    const [lo, hi] = stack.pop()!;
    const time = Number.isFinite(hi - lo)
      ? lo + (hi - lo) / 2
      : lo / 2 + hi / 2;
    const result = certifySweepInterval(
      first,
      second,
      maxPenetration,
      startSeconds,
      endSeconds,
      lo,
      hi,
      time,
    );
    if (result === "clear") continue;
    if (result === "violation") {
      const t = (time - startSeconds) / (endSeconds - startSeconds);
      if (!Number.isFinite(t) || !Number.isFinite(endSeconds - startSeconds))
        return defer("precision");
      let closest: IAutoMovieClosestSegmentPoints;
      try {
        closest =
          AutoMovieGeometryMath.closestPointsBetweenSegments(a(t), b(t), c(t), d(t));
      } catch {
        return defer("precision");
      }
      const separation: number = closest.distance -
        first.radius -
        second.radius;
      if (!Number.isFinite(separation) || !(separation <
        -maxPenetration))
        return defer("precision");
      const point: IAutoMovieVector3 = V.prepareLerp(closest.pointA, closest.pointB)(
        first.radius / (first.radius + second.radius),
      );
      if (![point.x, point.y, point.z].every(Number.isFinite))
        return defer("precision");
      return {
        success: true,
        value: {
          type: basis === "proxy" ? "proxy" : "confirmed",
          seconds: time,
          startSeconds: lo,
          endSeconds: hi,
          separation,
          point,
          compared,
        },
      };
    }
    if (time === lo || time === hi) return defer("precision");
    stack.push([time, hi], [lo, time]);
  }
  return { success: true, value: { type: "clear", basis, compared } };
}
