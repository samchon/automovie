import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

/**
 * Sco's defaults (`BasicTrustRegionSQP::initParameters`, `optimizers.cpp`
 * lines 158-176 at the same commit), each in the problem's own units.
 */
export const HUMAN_SEQUENTIAL_CONVEX_DEFAULTS: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters> =
  {
    improveRatioThreshold: 0.25,
    minTrustBoxSize: 1e-4,
    minApproxImprove: 1e-4,
    minApproxImproveFrac: -Infinity,
    maxIter: 50,
    trustShrinkRatio: 0.1,
    trustExpandRatio: 1.5,
    cntTolerance: 1e-4,
    maxMeritCoeffIncreases: 5,
    meritCoeffIncreaseRatio: 10,
    meritErrorCoeff: 10,
    trustBoxSize: 0.1,
  };
