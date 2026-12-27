import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The number of sides of a round section whose flat sides leave the circle by no more
 * than `error`, metres.
 *
 * @param radius The largest radius of the cord, metres.
 */
export function countCordSides(radius: number, error: number): number {
  return radius <= error
    ? 3
    : Math.max(
        3,
        Math.ceil(Math.PI / AutoMovieGeometryMath.acos(1 - error / radius)),
      );
}
