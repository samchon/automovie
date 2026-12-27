import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Return the conditional RANSAC trial count for a uniform unique-index
 * sample. No confidence needs one trial, and no count of trials gives certainty.
 * Impossible counts or confidence outside `[0, 1)` return `Infinity`.
 */
export function requiredRecoveryCameraTrials(
  population: number,
  inliers: number,
  sampleSize: number,
  confidence: number,
): number {
  if (
    Number.isSafeInteger(population) &&
    Number.isSafeInteger(inliers) &&
    Number.isSafeInteger(sampleSize) &&
    sampleSize >= 1 &&
    inliers >= sampleSize &&
    inliers <= population &&
    confidence >= 0 &&
    confidence < 1
  ) {
    if (inliers === population || confidence === 0) return 1;
    let success: number = 1;
    for (let at: number = 0; at < sampleSize; at++)
      success *= (inliers - at) / (population - at);
    if (success > 0 && success < 1) {
      const required: number = Math.ceil(
        AutoMovieGeometryMath.log1p(-confidence) / AutoMovieGeometryMath.log1p(-success),
      );
      return required > 0 && required <= Number.MAX_SAFE_INTEGER
        ? required
        : Infinity;
    }
    return Infinity;
  }
  return Infinity;
}
