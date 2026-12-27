import type { IAutoMovieRecoveryCameraMapBudget } from "../contracts";

/** Limits for the corner observations and iterations of a calibration. */
export type IRecoveryPhotoBoardBudget = Pick<
  IAutoMovieRecoveryCameraMapBudget,
  "maxObservations" | "maxResectionTrials" | "maxRefinementIterations" | "maxSingularSweeps"
>;
