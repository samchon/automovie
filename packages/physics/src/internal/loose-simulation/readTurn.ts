import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Read the rotation vector of a unit quaternion, radians, the shorter way round. */
export function readTurn(
  [x, y, z, w]: readonly [number, number, number, number],
): [number, number, number] {
  const size: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return [0, 0, 0];
  const share: number = (2 *
    AutoMovieGeometryMath.atan2(w < 0 ? -size : size, Math.abs(w))) /
    size;
  return [share * x, share * y, share * z];
}
