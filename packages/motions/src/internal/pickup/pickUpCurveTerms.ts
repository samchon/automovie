import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * Express one component in seconds from a new origin inside its segment.
 *
 * Horner substitution of t + shift preserves the degree, even for an
 * integrated quintic. Scalar stop tracks use the exact stop values as
 * playback does (Flash and Hogan 1985).
 */
export function pickUpCurveTerms(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  axis: number,
  origin: number,
): number[] {
  const start: number = curve.times[segment]!;
  const first: number = (segment * curve.width + axis) * (curve.degree + 1);
  const row: number[] = curve.coefficients.slice(
    first,
    first + curve.degree + 1,
  );
  if (curve.stops !== undefined) {
    const from: number = curve.stops[segment]!;
    const span: number = curve.times[segment + 1]! - start;
    const cubic: number = (curve.stops[segment +
      1]! -
      from) /
      span /
      span /
      span;
    row.splice(
      0,
      row.length,
      from,
      0,
      0,
      10 * cubic,
      -15 * cubic / span,
      6 * cubic / span / span,
    );
  }
  const shift: number = origin - start;
  if (shift !== 0)
    for (let i: number = row.length - 2; i >= 0; --i)
      for (let j: number = i; j < row.length - 1; ++j)
        row[j] = row[j]! + shift * row[j + 1]!;
  return row;
}
