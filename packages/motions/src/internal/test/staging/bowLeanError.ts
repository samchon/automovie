import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Angle between the hip-to-chest line and the stated forward lean, including any sideways drift. */
export function bowLeanError(from: IAutoMovieVector3, to: IAutoMovieVector3, degrees: number): number {
  const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z;
  const radians = degrees * Math.PI / 180;
  const up = Math.cos(radians), ahead = Math.sin(radians);
  const across = Math.hypot(x, y * ahead - z * up);
  return AutoMovieGeometryMath.atan2(across, y * up + z * ahead) * 180 / Math.PI;
}
