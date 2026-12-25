import type { IRecoveryLeastSquaresRules } from "./IRecoveryLeastSquaresRules";

/**
 * Rules of Ceres Solver: a trust-region radius of `1e4` at the start and at
 * most `1e16`, a least relative decrease of `1e-3`, and tolerances of `1e-10`
 * for the gradient and `1e-8` for the step. The damping is the reciprocal of
 * the radius. The tolerance of the cost is `1e-8`, a hundredth of the Ceres
 * default, because a flat valley of weak depth still moves below `1e-6`.
 *
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/solver.h#L274-L340
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the figures
 * of its trust region
 */
export const RECOVERY_LEAST_SQUARES_RULES: IRecoveryLeastSquaresRules = {
  damping: 1e-4,
  acceptance: 1e-3,
  minimumDamping: 1e-16,
  maximumDamping: 1e32,
  gradient: 1e-10,
  step: 1e-8,
  cost: 1e-8,
};
