import type { IAutoMovieRecoveryCameraMapBudget } from "@automovie/interface";

/** Limits for corner observations and the dense numerical calibration only. */
export type IRecoveryPhotoBoardBudget = Pick<
  IAutoMovieRecoveryCameraMapBudget,
  "maxObservations" | "maxResectionTrials" | "maxRefinementIterations" | "maxLinearEntries" | "maxSingularSweeps"
>;
