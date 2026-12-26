import type { IAutoMovieVector3 } from "@automovie/interface";

/** Keep the chosen witness and its signed distance together, independently of the bounds. */
export function copyReadout(
  from: Readonly<Record<"normal" | "pointA" | "pointB", IAutoMovieVector3>> & {
    readonly distance: number;
    readonly exhausted?: boolean;
  },
  into: Readonly<Record<"normal" | "pointA" | "pointB", IAutoMovieVector3>> & {
    distance: number;
    exhausted?: boolean;
  },
): void {
  into.distance = from.distance;
  Object.assign(into.normal, from.normal);
  Object.assign(into.pointA, from.pointA);
  Object.assign(into.pointB, from.pointB);
  if (from.exhausted !== undefined) into.exhausted = from.exhausted;
}
