/**
 * Return the conditional RANSAC trial count for a uniform unique-index
 * sample at confidence strictly between zero and one.
 */
export function requiredRecoveryCameraTrials(
  population: number,
  inliers: number,
  sampleSize: number,
  confidence: number,
): number {
  if (
    population < 0 ||
    inliers < 0 ||
    inliers > population ||
    sampleSize < 1 ||
    confidence <= 0 ||
    confidence >= 1
  )
    throw new Error("camera-sampling: counts and confidence required");
  if (population < sampleSize || inliers < sampleSize) return Infinity;
  let success: number = 1;
  for (let at: number = 0; at < sampleSize; at++)
    success *= (inliers - at) / (population - at);
  if (success === 1) return 1;
  if (success <= 0) return Infinity;
  const required: number = Math.ceil(
    Math.log1p(-confidence) / Math.log1p(-success),
  );
  return required > 0 && required <= Number.MAX_SAFE_INTEGER
    ? required
    : Infinity;
}
