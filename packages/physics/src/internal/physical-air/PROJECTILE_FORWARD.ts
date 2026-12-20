import type { IAutoMovieVector3 } from "@automovie/interface";

/** Model forward, +Z, which a velocity attitude turns onto the flight. */
export const PROJECTILE_FORWARD: Readonly<IAutoMovieVector3> = {
  x: 0,
  y: 0,
  z: 1,
};
