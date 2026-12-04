import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";

/** Evaluate each coordinate by Horner's rule at the normalized second. */
export function readHumanQuinticPositions(
  coefficients: IHumanQuinticSegmentSegment["coefficients"],
  u: number,
): number[] {
  return coefficients.map(
    (b: readonly number[]): number =>
      b[0]! +
      u * (b[1]! + u * (b[2]! + u * (b[3]! + u * (b[4]! + u * b[5]!)))),
  );
}
