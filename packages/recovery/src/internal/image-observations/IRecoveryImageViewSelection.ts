import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
} from "@automovie/interface";

/** The usable views of an observation and what was wrong with it. */
export interface IRecoveryImageViewSelection {
  /** Usable views in their given order, with the rows that lie on their charts. */
  observation: IAutoMovieRecoveryImageObservation;

  /** What was left out or replaced, at its address in the given observation. */
  findings: IAutoMovieRecoveryError.IAdmission[];
}
