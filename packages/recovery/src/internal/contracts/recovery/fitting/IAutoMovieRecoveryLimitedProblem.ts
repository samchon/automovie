/**
 * Any state to be fitted by its residuals while limits hold.
 *
 * The objective is half the sum of the squared residuals. A nonnegative cost
 * `f` of another form is one residual of the square root of `2 f`.
 */
export interface IAutoMovieRecoveryLimitedProblem<State> {
  /** Start strictly within every limit. */
  readonly initial: State;

  /** Residuals of a state, or `null` where they are undefined. */
  readonly residuals: (state: State) => readonly number[] | null;

  /** One value for each limit, negative within it. Return an empty list for none. */
  readonly limits: (state: State) => readonly number[];

  /** Derivatives of both at a state by the components of a step. */
  readonly differentiate: (
    state: State,
  ) => IAutoMovieRecoveryLimitedProblem.ISlopes;

  /** A new state moved by one step, or `null` where it does not exist. */
  readonly move: (state: State, step: readonly number[]) => State | null;
}

export namespace IAutoMovieRecoveryLimitedProblem {
  /** One row for each residual and limit, one column for each unknown. */
  export interface ISlopes {
    readonly residuals: readonly (readonly number[])[];
    readonly limits: readonly (readonly number[])[];

    /**
     * For each limit, rows whose squares sum to its second derivative, such as
     * `[1.4, 0]` and `[0, 1.4]` for `x^2 + y^2`. Omit it for straight limits.
     * A curved limit without it takes many more trials.
     */
    readonly bends?: readonly (readonly (readonly number[])[])[];
  }
}
