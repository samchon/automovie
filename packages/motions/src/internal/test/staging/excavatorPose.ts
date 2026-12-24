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
  const level: number = radius - ahead - c * Math.cos(slope);
  const rise: number = height - pivot - c * Math.sin(slope);
  const fold: number = -Math.acos((level ** 2 + rise ** 2 - a ** 2 - b ** 2) / (2 * a * b));
  const lift: number = Math.atan2(rise, level) - Math.atan2(b * Math.sin(fold), a + b * Math.cos(fold));
  const [boom, stick] = [(lift * 180) / Math.PI, (fold * 180) / Math.PI];
  return { boom, stick, bucket: pitch - boom - stick };
}
