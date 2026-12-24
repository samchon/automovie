import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A turn about one axis, degrees by the right-hand rule. */
export function turnedBy(axis: "x" | "y" | "z", degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: 0, w: Math.cos(half), [axis]: Math.sin(half) };
}
