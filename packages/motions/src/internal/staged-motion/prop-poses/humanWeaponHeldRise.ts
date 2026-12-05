import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The least step along a line from a point that brings it within a distance
 * of a centre: 0 when it already is, the smaller root of `|d + s u|^2 = r^2`
 * ahead of it otherwise, with `d` the point's offset from the centre and `u`
 * the line's unit direction; undefined when the line never comes that near
 * ahead.
 * Parameter d: The point's offset from the centre, metres.
 * Parameter u: The line's unit direction.
 * Parameter r: The distance, metres.
 * Returns: The step, metres, or undefined.
 */
export function humanWeaponHeldRise(
  d: IAutoMovieVector3,
  u: IAutoMovieVector3,
  r: number,
): number | undefined {
  const c: number = AutoMovieEngineVector3.dot(d, d) - r * r;
  if (c <= 0) return 0;
  const b: number = AutoMovieEngineVector3.dot(d, u);
  const disc: number = b * b - c;
  if (disc < 0) return undefined;
  const step: number = -b - Math.sqrt(disc);
  return step >= 0 ? step : undefined;
}
