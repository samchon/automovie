import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/**
 * Project the saved fit policy so caller extensions cannot retain geometry.
 *
 * A ball that is not harder than one shows no surface of its own, so such a
 * hardness is left out and the fit chooses one.
 */
export function admitMetaballPolicy(
  policy: Artifact.IPolicy,
): Artifact.IPolicy {
  const { toleranceMm, maxElements, maxIterations, maxSamples,
    sourceOrientationSign, exactCoordinateAliases, hardness } = policy;
  if (toleranceMm * METRES_PER_MILLIMETRE <= 0 ||
      [maxElements, maxIterations, maxSamples].some((n: number): boolean => !Number.isSafeInteger(n) || n < 1))
    throw new RangeError("Invalid tolerance or fit limits.");
  return {
    toleranceMm,
    maxElements,
    maxIterations,
    maxSamples,
    sourceOrientationSign,
    exactCoordinateAliases,
    ...(hardness !== undefined && hardness > 1 && hardness < Infinity ? { hardness } : {}),
  };
}
