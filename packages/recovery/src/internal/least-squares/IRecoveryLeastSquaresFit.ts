/** End of one least-squares refinement. */
export interface IRecoveryLeastSquaresFit<
  State,
  Evaluation,
  Interruption = never,
  Model = unknown,
> {
  /** Last accepted state. */
  readonly state: State;

  /** Measurement of that state. */
  readonly evaluation: Evaluation;

  /**
   * Last factored model valid at the returned `state`, or `null` when
   * termination occurred immediately after accepting a step or before factoring.
   */
  readonly model?: Model | null;

  /**
   * Why the refinement ended. `gradient`, `step` and `cost` are convergence.
   * `stalled` ran out of damping without a decrease and `nonfinite` left the
   * range of the numbers.
   */
  readonly termination:
    | "gradient"
    | "step"
    | "cost"
    | "iteration-budget"
    | "stalled"
    | "nonfinite"
    | "interrupted";

  /**
   * Number of evaluated trials.
   *
   * @minimum 0
   */
  readonly iterations: number;

  /**
   * Number of accepted trials.
   *
   * @minimum 0
   */
  readonly acceptedSteps: number;

  /** What the caller's poll returned when it interrupted the refinement. */
  readonly interruption: Interruption | null;
}
