/**
 * A function's derivatives at a point, its Hessian convexified
 * (`createHumanSequentialConvexProblem`).
 */
export interface IHumanSequentialConvexDerivatives {
  /**
   * The gradient.
   */
  gradient: number[];

  /**
   * The Hessian, convexified.
   */
  hessian: number[][];
}
