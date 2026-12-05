import type { Kicked } from "./Kicked";

/**
 * Alternating flutter-kick hip and knee joints at a kick phase.
 */
export function legs(
  angle: number,
): Readonly<Record<Kicked, readonly [number, number, number]>> {
  const hip: number = 10 * Math.sin(angle);
  const knee: number = 15 * Math.sin(angle + 0.6);
  return {
    leftUpperLeg: [hip, 0, 0],
    rightUpperLeg: [-hip, 0, 0],
    leftLowerLeg: [15 + knee, 0, 0],
    rightLowerLeg: [15 - knee, 0, 0],
  };
}
