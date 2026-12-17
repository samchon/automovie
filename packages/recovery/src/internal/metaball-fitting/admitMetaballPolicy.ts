import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

/** Project the saved fit policy so caller extensions cannot retain geometry. */
export function admitMetaballPolicy(
  policy: Artifact.IPolicy,
): Artifact.IPolicy {
  const { toleranceMm, maxElements, maxIterations, maxSamples,
    sourceOrientationSign, exactCoordinateAliases } = policy;
  if (toleranceMm / 1000 <= 0 ||
      [maxElements, maxIterations, maxSamples].some((n: number): boolean => !Number.isSafeInteger(n) || n < 1))
    throw new RangeError("Invalid tolerance or fit limits.");
  return {
    toleranceMm,
    maxElements,
    maxIterations,
    maxSamples,
    sourceOrientationSign,
    exactCoordinateAliases,
  };
}
