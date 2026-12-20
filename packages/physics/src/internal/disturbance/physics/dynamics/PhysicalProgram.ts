/** Types used by the disturbance solver. */
export namespace PhysicalProgram {

  /** One sparse row `a x = value` or `a x >= value`. */
  export interface ISolveXpbdDualActiveSetRow {
    /** Variable indexes read by the row. */
    indices: number[];
    /** Coefficients aligned with `indices`. */
    weights: number[];
    /** The row's right side. */
    value: number;
  }


  /** A strictly convex diagonal quadratic program. */
  export interface ISolveXpbdDualActiveSetProblem {
    /** Positive objective diagonal. */
    diagonal: number[];
    /** The objective's linear term. */
    linear: number[];
    /** Equality rows. */
    equalities: ISolveXpbdDualActiveSetRow[];
    /** Inequality rows. */
    inequalities: ISolveXpbdDualActiveSetRow[];
    /** Violated inequalities to try first, usually the previous active set. */
    prefer: readonly number[];
    /** Include the dual multiplier of every active inequality in the result. */
    multipliers?: boolean;
  }


  /** The minimizer and inequalities active at it. */
  export interface ISolveXpbdDualActiveSetResult {
    /** The minimizer. */
    primal: number[];
    /** Active inequality indexes. */
    active: number[];
    /** Nonnegative coefficients of the active row normals, in active order. */
    multipliers?: number[];
  }
}
