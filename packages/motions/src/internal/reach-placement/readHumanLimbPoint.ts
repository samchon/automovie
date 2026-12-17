import type { IAutoMovieVector3 } from "@automovie/interface";

/** A single point on a live segment. Both endpoints change on every read.
 * Keep the operation order of AutoMovieCoreVector3.prepareLerp. */
export function readHumanLimbPoint(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  share: number,
): IAutoMovieVector3 {
  const { x, y, z }: IAutoMovieVector3 = from;
  return {
    x: x + (to.x - x) * share,
    y: y + (to.y - y) * share,
    z: z + (to.z - z) * share,
  };
}
