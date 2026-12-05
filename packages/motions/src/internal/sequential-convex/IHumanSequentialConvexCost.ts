/**
 * A cost of a sequential convex problem in functions (`CostFromFunc`,
 * `createHumanSequentialConvexProblem`).
 */
export interface IHumanSequentialConvexCost {
  /**
   * The cost's value at a point.
   */
  f: (x: readonly number[]) => number;

  /**
   * Whether it is convexified with its full Hessian (`full_hessian`); its
   * diagonal otherwise.
   */
  full: boolean;

  /**
   * The variables it reads (`vars_`); every variable when absent. Its
   * derivatives are taken in these alone.
   */
  variables?: readonly number[];
}
