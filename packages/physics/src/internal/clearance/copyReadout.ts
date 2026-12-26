import type { IAutoMovieVector3 } from "@automovie/interface";

/** Copy both points and the direction of one reading into another one. */
export function copyReadout(
  from: Readonly<Record<"normal" | "pointA" | "pointB", IAutoMovieVector3>> & {
    readonly exhausted?: boolean;
  },
  into: Readonly<Record<"normal" | "pointA" | "pointB", IAutoMovieVector3>> & {
    exhausted?: boolean;
  },
): void {
  Object.assign(into.normal, from.normal);
  Object.assign(into.pointA, from.pointA);
  Object.assign(into.pointB, from.pointB);
  if (from.exhausted !== undefined) into.exhausted = from.exhausted;
}
