import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraPairAlternative,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapJointFit,
} from "../contracts";

import { endsRecoveryScene } from "../camera-scene/endsRecoveryScene";

/**
 * Grow an estimate from every motion that its seed pair allows and keep the
 * one that further views confirm best.
 *
 * Two views of a plane leave two motions that explain the pair alike. Only one
 * of them puts the points where a third view sees them, so more registered
 * views decide, then more landmarks, then the lower cost of the joint fit. The
 * seed of the result carries the motion it was grown from as its pose, and the
 * other motions as alternatives.
 *
 * @param grow Builds the estimate from one seed.
 * @param register Counts the views that an estimate registered.
 * @returns The best estimate. A cancellation or a spent total of the run
 *   returns it as a failure; any other refusal keeps what was found before it.
 */
export function growRecoverySeeds<
  Estimate extends { readonly landmarks: readonly unknown[]; readonly joint: IAutoMovieRecoveryMapJointFit | null },
>(
  seed: IAutoMovieRecoveryCameraPairEstimate,
  grow: (
    seed: IAutoMovieRecoveryCameraPairEstimate,
  ) => IAutoMovieResult<Estimate, IAutoMovieRecoveryError, Estimate | null>,
  register: (estimate: Estimate) => number,
): IAutoMovieResult<Estimate, IAutoMovieRecoveryError, Estimate | null> {
  let best: ReturnType<typeof grow> = grow(seed);
  if (!seed.success) return best;
  const motions: IAutoMovieRecoveryCameraPairAlternative[] = [
    {
      pose: seed.pose,
      inliers: seed.consensus.inliers,
      medianSymmetricPointLinePx: seed.consensus.medianSymmetricPointLinePx!,
    },
    ...seed.alternatives,
  ];
  function excels(a: Estimate, b: Estimate): boolean {
    return (
      register(a) - register(b) ||
      a.landmarks.length - b.landmarks.length ||
      (b.joint?.finalCost ?? Infinity) - (a.joint?.finalCost ?? Infinity)
    ) > 0;
  }
  for (const motion of motions.slice(1)) {
    if (!best.success) break;
    const next: ReturnType<typeof grow> = grow({
      ...seed,
      pose: motion.pose,
      alternatives: motions.filter(
        (other: IAutoMovieRecoveryCameraPairAlternative): boolean => other !== motion,
      ),
    });
    if (next.success) {
      if (excels(next.value, best.value)) best = next;
    } else if (endsRecoveryScene(next.errors))
      return { ...next, value: best.value };
    else break;
  }
  return best;
}
