import type {
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";

/**
 * Checks the increasing source chart and the requested work policy before
 * sampling.
 */
export function validateRecoveryCompactApproximation(
  curve: IAutoMoviePiecewisePlanarCurveSource,
  options: IAutoMovieCompactCurveApproximation.IOptions,
): string[] {
  const errors: string[] = [];
  function outside(t: number): boolean {
    return t <= curve.domain.start || t >= curve.domain.end;
  }
  if (curve.domain.start >= curve.domain.end)
    errors.push("Source domain must be strictly increasing.");
  if (curve.breaks.some(outside))
    errors.push(
      "Every supplied break must lie strictly inside the source domain.",
    );
  if (options.toleranceMm <= 0)
    errors.push("toleranceMm must be positive.");
  if (
    !Number.isSafeInteger(options.maximumPieces) ||
    !Number.isSafeInteger(options.maximumDepth) ||
    options.maximumPieces < 1 ||
    options.maximumDepth < 1 ||
    options.maximumDepth > 52
  )
    errors.push(
      "Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision.",
    );
  if (
    !Number.isSafeInteger(options.maximumQueries) ||
    options.maximumQueries < 1
  )
    errors.push("A query budget of at least one is required.");
  if (curve.knots.some(outside))
    errors.push(
      "Source observation knots must lie strictly inside the domain.",
    );
  return errors;
}
