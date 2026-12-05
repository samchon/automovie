import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A target's signed bearing off a heading on the floor.
 * Parameter heading: The heading, degrees about `+Y` from `+Z`, positive toward
 * `+X`.
 * Parameter from: The point the bearing is read from, world metres.
 * Parameter target: The target, world metres.
 * Returns: Degrees from -180 to 180, positive toward the performer's left.
 */
export function humanMountedPresentationBearing(
  heading: number,
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
): number {
  const h: number = (heading * Math.PI) / 180;
  const dx: number = target.x - from.x;
  const dz: number = target.z - from.z;
  const ahead: number = dx * Math.sin(h) + dz * Math.cos(h);
  const left: number = dx * Math.cos(h) - dz * Math.sin(h);
  return (Math.atan2(left, ahead) * 180) / Math.PI;
}
