import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

/** Project the saved fit policy so caller extensions cannot retain geometry. */
export function admitMetaballPolicy(policy: Artifact.IPolicy): Artifact.IPolicy {
  const { toleranceMm, maxElements, maxIterations, maxSamples,
    sourceOrientationSign, exactCoordinateAliases } = policy;
  if (!(Number.isFinite(toleranceMm) && toleranceMm / 1000 > 0) ||
      [maxElements, maxIterations, maxSamples].some(n => !Number.isSafeInteger(n) || n < 1) ||
      (sourceOrientationSign !== 1 && sourceOrientationSign !== -1) ||
      (exactCoordinateAliases !== true && exactCoordinateAliases !== false))
    throw new RangeError("Invalid tolerance, fit limits or orientation policy.");
  return { toleranceMm, maxElements, maxIterations, maxSamples,
    sourceOrientationSign, exactCoordinateAliases };
}
