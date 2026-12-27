import type {
  IAutoMovieRecoveryFeasibleDirectionReport,
} from "../reconstruction/IAutoMovieRecoveryFeasibleDirectionReport";
import type {
  IAutoMovieRecoveryFeasibleTrials,
} from "../reconstruction/IAutoMovieRecoveryFeasibleTrials";
import type {
  IAutoMovieRecoverySqpReport,
} from "./IAutoMovieRecoverySqpReport";

/** Last feasible state and explicit normal or incomplete termination. */
export interface IAutoMovieRecoveryFeasibleFit<State> {
  /** Last accepted feasible state, unchanged when no trial was accepted. */
  state: State;

  /**
   * True only for normal original-coordinate stationarity with finite
   * certificate.
   */
  converged: boolean;

  /** Feasibility alone, tiny step or convex budget exhaustion never means KKT. */
  termination:
    | "kkt"
    | "iteration-budget"
    | "direction-incomplete"
    | "abnormal-or-stalled";

  /**
   * All actual nonlinear evaluations, including qualified unselected
   * candidates.
   */
  iterations: number;

  /**
   * Selected local state updates passing actual feasibility and Armijo;
   * qualified unselected evaluations do not count as updates or convergence.
   */
  acceptedSteps: number;

  /** Actual cost at the initial feasible state. */
  initialCost: number;

  /** Actual cost at state over the same population. */
  finalCost: number;

  /** Actual validated physical-normal tolerance; the inner QP uses its square. */
  tolerance: number;

  /**
   * Last checked objective-row multiplier, distinct from the full private
   * multiplier array.
   */
  objectiveMultiplier: number | null;

  /**
   * Last maximum original-coordinate Lagrangian gradient component; null
   * without stable positive objective multiplier.
   */
  stationarity: number | null;

  /**
   * Objective-gradient scale of the last physically checked model, not a
   * geometric error tolerance.
   */
  stationarityScale: number | null;

  /**
   * Last physical model passed the original normal KKT checks; QP qualification
   * is separately required for convergence.
   */
  normalKktQualified: boolean;

  /**
   * Last maximum absolute original multiplier times nonlinear g; null for
   * abnormal multipliers.
   */
  complementarity: number | null;

  /**
   * Last baseline pure-QP scalar stop and residuals, distinct from any applied
   * mixture or curvature step.
   */
  lastDirection: IAutoMovieRecoveryFeasibleDirectionReport | null;

  /**
   * Latest optional working-space/arc evidence, distinct from the baseline QP
   * certificate.
   */
  lastSqp: IAutoMovieRecoverySqpReport | null;

  /** Fixed-size actual path/failure counts, without geometry or trial history. */
  trials: IAutoMovieRecoveryFeasibleTrials;
}
