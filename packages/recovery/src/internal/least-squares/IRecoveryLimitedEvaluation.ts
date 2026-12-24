/** Measurement of a state strictly within its limits. */
export interface IRecoveryLimitedEvaluation {
  /** The objective plus the weighted barrier, which one stage minimizes. */
  readonly cost: number;

  /** What the caller wants to be small. */
  readonly objective: number;
}
