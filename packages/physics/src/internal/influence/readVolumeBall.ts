import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Read the radius of the ball that has a volume.
 *
 * A centre whose pull falls with the squared distance pulls such a ball on the mean as it pulls the middle. Once the centre is
 * within the ball, that mean falls evenly to 0.
 *
 * @param volume Cubic metres.
 * @returns Metres.
 */
export function readVolumeBall(volume: number): number {
  return AutoMovieGeometryMath.pow((3 * volume) / (4 * Math.PI), 1 / 3);
}
