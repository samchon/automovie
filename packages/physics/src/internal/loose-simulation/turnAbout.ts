import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Write the quaternion of a turn by a rotation vector, radians. */
export function turnAbout(
  x: number,
  y: number,
  z: number,
): [number, number, number, number] {
  const angle: number = Math.sqrt(x * x + y * y + z * z);
  if (angle === 0) return [0, 0, 0, 1];
  const share: number = AutoMovieGeometryMath.sin(angle / 2) / angle;
  return [share * x, share * y, share * z, AutoMovieGeometryMath.cos(angle / 2)];
}
