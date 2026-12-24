import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Seconds a drag-free flight takes over a displacement when it leaves at a
 * given speed.
 *
 * With `|d - g t² / 2|² = speed² t²` the time satisfies a quadratic in `t²`.
 * The low arc's root is rationalised, as the plain difference cancels. A body
 * thrown straight up to return to its place has only the high arc.
 *
 * @returns The seconds, or null beyond reach.
 */
export function flightTimeAtSpeed(
  delta: IAutoMovieVector3,
  speed: number,
  arc: "low" | "high",
): number | null {
  const g: number = Gravity.STANDARD;
  const distance: number = V.length(delta);
  const b: number = speed * speed - g * delta.y;
  const reach: number = g * distance;
  if (b < reach) return null;
  const high: number = (b + Math.sqrt((b - reach) * (b + reach))) / 2;
  return arc === "high" || distance === 0
    ? (2 * Math.sqrt(high)) / g
    : distance / Math.sqrt(high);
}
