import type {
  IAutoMovieRecoveryLocalContinuationPreparation,
} from "../contracts";

/** The curve and witness records shared by open-run preparations. */
export type IRecoveryOpenRuns = Omit<
  IAutoMovieRecoveryLocalContinuationPreparation.IResult,
  "key"
>;
