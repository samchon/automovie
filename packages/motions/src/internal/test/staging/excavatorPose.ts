import { AutoMovieGeometryMath } from "@automovie/geometry";

import { EXCAVATOR } from "./EXCAVATOR";

/**
 * Degrees of boom, stick and bucket that bring the teeth to a place, by the law of cosines.
 *
 * Three hinges in one plane have one answer when the stick hangs below the line from the
 * pivot to its far end, and the ranges of the machine allow no other.
 *
 * @param radius Metres from the axis of the swing.
 * @param height Metres above the ground.
 * @param pitch Degrees of the bucket above the level.
 */
export function excavatorPose(radius: number, height: number, pitch: number): Readonly<Record<"boom" | "stick" | "bucket", number>> {
  const { ahead, height: pivot, boom: a, stick: b, bucket: c } = EXCAVATOR;
  const slope: number = (pitch * Math.PI) / 180;
  const level: number = radius - ahead - c * AutoMovieGeometryMath.cos(slope);
  const rise: number = height - pivot - c * AutoMovieGeometryMath.sin(slope);
  const fold: number = -AutoMovieGeometryMath.acos((level * level + rise * rise - a * a - b * b) / (2 * a * b));
  const lift: number = AutoMovieGeometryMath.atan2(rise, level)
    - AutoMovieGeometryMath.atan2(b * AutoMovieGeometryMath.sin(fold), a + b * AutoMovieGeometryMath.cos(fold));
  const [boom, stick] = [(lift * 180) / Math.PI, (fold * 180) / Math.PI];
  return { boom, stick, bucket: pitch - boom - stick };
}
