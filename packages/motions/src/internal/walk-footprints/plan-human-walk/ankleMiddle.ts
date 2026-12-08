import type { IAutoMovieVector3 } from "@automovie/interface";

/** The midpoint of a pair of ankles projected onto the floor. */
export function ankleMiddle(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: (left.x + right.x) / 2, y: 0, z: (left.z + right.z) / 2 };
}
