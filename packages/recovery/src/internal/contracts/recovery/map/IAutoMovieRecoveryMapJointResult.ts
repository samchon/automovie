import type {
  IAutoMovieRecoveryMapJointFit,
} from "../fitting/IAutoMovieRecoveryMapJointFit";
import type { IAutoMovieRecoveryMapState } from "./IAutoMovieRecoveryMapState";

/** Owned numerical state and explicit fixed-population joint termination. */
export interface IAutoMovieRecoveryMapJointResult extends IAutoMovieRecoveryMapState {
  /** Actual numerical termination over the same ordered observations. */
  report: IAutoMovieRecoveryMapJointFit;
}
