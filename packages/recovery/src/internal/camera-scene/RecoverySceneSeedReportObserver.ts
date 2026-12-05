import type { IAutoMovieRecoveryMapJointFit } from "@automovie/interface";

/** The observer for a completed seed fit and its charged scene work. */
export type RecoverySceneSeedReportObserver = (
  points: number,
  observations: number,
  report: IAutoMovieRecoveryMapJointFit | null,
) => void;
