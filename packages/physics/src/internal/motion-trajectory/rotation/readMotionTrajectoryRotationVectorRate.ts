import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The inverse exponential differential `w + r cross w/2 + r cross (r cross
 * w)/12`.
 *
 * For `q' = q w/2` this is the body-frame Bernoulli series through its second
 * bracket. The third Bernoulli number is zero, retaining order five as well
 * as four (Munthe-Kaas 1999, Appl Numer Math 29:115-127).
 */
export function readMotionTrajectoryRotationVectorRate(
  r: IAutoMovieVector3 | undefined,
  w: IAutoMovieVector3 | undefined,
): IAutoMovieVector3 | undefined {
  if (r === undefined || w === undefined) return w;
  const ax: number = r.y * w.z - r.z * w.y;
  const ay: number = r.z * w.x - r.x * w.z;
  const az: number = r.x * w.y - r.y * w.x;
  const bx: number = r.y * az - r.z * ay;
  const by: number = r.z * ax - r.x * az;
  const bz: number = r.x * ay - r.y * ax;
  return {
    x: w.x + ax / 2 + bx / 12,
    y: w.y + ay / 2 + by / 12,
    z: w.z + az / 2 + bz / 12,
  };
}
