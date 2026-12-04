import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { bernstein } from "./bernstein";
import { preparePowerHumanSegment } from "../action-preparation/preparePowerHumanSegment";

/** Convert a prepared polynomial over a subinterval to its Bernstein controls. */
export function prepareBernsteinHumanSegment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
): (start: number, end: number) => readonly number[] {
  const prepare = preparePowerHumanSegment(curve, segment, value);
  const degree: number = curve.degree;
  return (start, end): readonly number[] => {
    const powers: readonly number[] = prepare(start, end);
    return Array.from({ length: degree + 1 }, (_unused, i): number =>
      bernstein(powers, degree, i),
    );
  };
}
