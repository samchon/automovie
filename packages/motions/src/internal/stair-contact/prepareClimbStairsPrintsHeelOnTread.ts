import type { IClimbStairsPrintsRun } from "./IClimbStairsPrintsRun";

/**
 * Centre a fitting sole or place its overhang on the permitted nosing.
 * Returns: Where the heel stands along the flight on a tread, metres.
 */
export function prepareClimbStairsPrintsHeelOnTread(
  stairs: IClimbStairsPrintsRun,
  length: number,
  margin: number,
  sign: number,
): (level: number) => number {
  const { first, tread, count }: IClimbStairsPrintsRun = stairs;
  if (length <= tread - 2 * margin) {
    const ahead: number = (tread - length) / 2;
    return (level: number): number => first + (level - 1) * tread + ahead;
  }
  return (level: number): number => {
    const edge: number = first + (level - 1) * tread;
    // The last tread is the landing: it has no far edge to keep from.
    if (level === count) return edge + margin;
    return sign > 0 ? edge - margin : edge + tread + margin - length;
  };
}
