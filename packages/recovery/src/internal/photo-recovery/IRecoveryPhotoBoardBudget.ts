import type { IAutoMovieRecoveryCameraMapBudget } from "@automovie/interface";

/** Limits for the corner observations and iterations of a calibration. */
export type IRecoveryPhotoBoardBudget = Pick<
  IAutoMovieRecoveryCameraMapBudget,
  "maxObservations" | "maxResectionTrials" | "maxRefinementIterations" | "maxSingularSweeps"
>;
