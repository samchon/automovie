import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/** Write the quaternion of a turn by a rotation vector, radians. */
export function turnAbout(
  x: number,
  y: number,
  z: number,
): [number, number, number, number] {
  const angle: number = Math.sqrt(x * x + y * y + z * z);
  if (angle === 0) return [0, 0, 0, 1];
  const share: number = Math3.sin(angle / 2) / angle;
  return [share * x, share * y, share * z, Math3.cos(angle / 2)];
}
