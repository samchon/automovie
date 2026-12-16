import type {
  IAutoMovieConicApproximation,
  IAutoMoviePlanarCurveSource,
} from "@automovie/interface";

/**
 * Checks the increasing source chart and the requested work policy before
 * sampling.
 */
export function validateRecoveryConicApproximation(
  curve: IAutoMoviePlanarCurveSource,
  options: IAutoMovieConicApproximation.IOptions,
): string[] {
  const errors: string[] = [];
  if (
    !Number.isFinite(curve.domain.start) ||
    !Number.isFinite(curve.domain.end) ||
    curve.domain.start >= curve.domain.end
  )
    errors.push("Source domain must be strictly increasing.");
  if (
    curve.breaks.some(
      (t: number): boolean =>
        !Number.isFinite(t) || t <= curve.domain.start || t >= curve.domain.end,
    )
  )
    errors.push(
      "Every supplied break must lie strictly inside the source domain.",
    );
  if (!Number.isFinite(options.toleranceMm) || options.toleranceMm <= 0)
    errors.push("toleranceMm must be positive.");
  if (
    !Number.isSafeInteger(options.maximumArcs) ||
    !Number.isSafeInteger(options.maximumDepth) ||
    options.maximumArcs < 1 ||
    options.maximumDepth < 1 ||
    options.maximumDepth > 52
  )
    errors.push(
      "Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision.",
    );
  return errors;
}
