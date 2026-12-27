import type { IAutoMovieResult } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryMapJointFit,
} from "../fitting/IAutoMovieRecoveryMapJointFit";
import type {
  IAutoMovieRecoverySceneTrackRefusal,
} from "./IAutoMovieRecoverySceneTrackRefusal";

/** Callbacks through which a caller ends recovery early. */
export namespace AutoMovieRecoveryBudgetCallback {
  /** Nothing to continue, or the cancellation that stops the work. */
  export type ICheckpointStatus = undefined | IAutoMovieResult<null, IAutoMovieRecoveryError.ICancelled>;

  /** Poll before starting the next fitting or growth step. */
  export type Checkpoint = () => ICheckpointStatus;

  /**
   * Report progress at one phase of a scene transaction. One phase can be
   * reported many times with the same counts, since every trial polls it.
   */
  export type Progress = (
    phase: string,
    completed: number,
    total: number,
  ) => ICheckpointStatus;

  /**
   * Observe a detached proposal before or after numerical refinement, with the
   * tracks that gave no point for it.
   */
  export type Proposal = (
    points: number,
    observations: number,
    report: IAutoMovieRecoveryMapJointFit | null,
    refusedTracks: readonly IAutoMovieRecoverySceneTrackRefusal[],
  ) => ICheckpointStatus;
}
