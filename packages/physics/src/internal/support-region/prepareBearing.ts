import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ISupportContact } from "./ISupportContact";

/** Prepare the forces of one contact about the mean of all. */
export function prepareBearing(
  { point, normal, friction, pull }: ISupportContact,
  middle: Vector,
  arm: Vector = V.subtract(point, middle),
): IBearing {
  // The axis farthest from the normal gives the best conditioned tangent.
  const least: number = Math.min(
    Math.abs(normal.x),
    Math.abs(normal.y),
    Math.abs(normal.z),
  );
  const axis: Vector =
    Math.abs(normal.x) === least
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(normal.y) === least
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  return {
    arm,
    normal,
    tangent: V.normalize(V.cross(normal, axis)),
    // Both hold at the limits: 1 / Infinity is 0 and 1 / 0 is Infinity.
    cosine: 1 / AutoMovieGeometryMath.hypot(1, friction),
    sine: 1 / AutoMovieGeometryMath.hypot(1, 1 / friction),
    reach: pull < Infinity ? "cone" : friction > 0 ? "space" : "line",
    pull: pull < Infinity ? pull : 0,
  };
}
