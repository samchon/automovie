import type { ILooseContact } from "./ILooseContact";
import type { ILoosePressed } from "./ILoosePressed";

/** Give each point of a layer its number and its part of the area. */
export function numberPressed(
  points: readonly ILoosePressed[],
): readonly ILooseContact[] {
  const whole: number = points.reduce((sum, { area }) => sum + area, 0);
  return points.map((point, k) => ({
    ...point,
    id: FIRST - k,
    part: whole > 0 ? point.area / whole : 1 / points.length,
  }));
}

/** Number of the first point of a layer. Those before it have a meaning of their own. */
const FIRST: number = -3;
