import { log1pRecovery } from "../least-squares/log1pRecovery";

/**
 * Return the conditional RANSAC trial count for a uniform unique-index
 * sample. No confidence needs one trial, and no count of trials gives certainty.
 */
export function requiredRecoveryCameraTrials(
  population: number,
  inliers: number,
  sampleSize: number,
  confidence: number,
): number {
  if (population < sampleSize || inliers < sampleSize) return Infinity;
  let success: number = 1;
  for (let at: number = 0; at < sampleSize; at++)
    success *= (inliers - at) / (population - at);
  if (success >= 1 || confidence <= 0) return 1;
  if (success <= 0) return Infinity;
  const required: number = Math.ceil(
    log1pRecovery(-confidence) / log1pRecovery(-success),
  );
  return required > 0 && required <= Number.MAX_SAFE_INTEGER
    ? required
    : Infinity;
}
