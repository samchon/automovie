import type {
  IAutoMovieRecoveryPixelLimitReport,
} from "../map/IAutoMovieRecoveryPixelLimitReport";

/**
 * Joint refinement report for a fixed population of retained calibrated pixel
 * observations. It records the completed numerical fit, including its local
 * stopping condition and available optional diagnostics.
 */
export interface IAutoMovieRecoveryMapJointFit {
  /** Whether the fit reached its local numerical convergence rule. */
  converged: boolean;

  /**
   * Why the fit stopped. `gradient`, `step` and `cost` are convergence. After any
   * other end the result is the best map that was reached, and a fit can go on from it.
   *
   * - `iteration-budget`: The trials were spent.
   * - `stalled`: No damped step lowers the cost.
   * - `nonfinite`: A step left the range of the numbers.
   * - `pixel-limit`: No map was found that keeps every observation within the pixel
   *   limit. The result is the closest one, and its slack is negative.
   */
  termination:
    | "gradient"
    | "step"
    | "cost"
    | "iteration-budget"
    | "stalled"
    | "nonfinite"
    | "pixel-limit";

  /** Number of evaluated trials. */
  iterations: number;

  /** Trials that lowered the cost and were kept. */
  acceptedSteps: number;

  /**
   * Number of retained measurements used by both the initial and final
   * objectives.
   */
  observationCount: number;

  /**
   * Initial soft-L1 sum of the two-coordinate residual norms, in squared
   * pixels.
   */
  initialCost: number;

  /** Final soft-L1 sum on exactly the same observations, in squared pixels. */
  finalCost: number;

  /** Initial unweighted sum of squared Euclidean pixel residual norms. */
  initialSquaredError: number;

  /**
   * Final unweighted sum of squared Euclidean pixel residual norms on the fixed
   * population.
   */
  finalSquaredError: number;

  /**
   * Smallest visited singular-value ratio of the undamped, column-scaled
   * reduced camera design.
   */
  minimumCameraDesignRatio: number;

  /**
   * Smallest visited singular-value ratio of the undamped, column-scaled point
   * blocks.
   */
  minimumPointDesignRatio: number;

  /** How the fit ended within the pixel limit. Absent without that request. */
  pixelLimit?: IAutoMovieRecoveryPixelLimitReport;
}
