/**
 * A constraint function of a sequential convex problem in functions
 * (`ConstraintFromFunc`, `createHumanSequentialConvexProblem`).
 */
export interface IHumanSequentialConvexConstraint {
  /**
   * The constraint's values at a point: each 0, or each at most 0.
   */
  g: (x: readonly number[]) => readonly number[];

  /**
   * Whether the values are equalities (`EQ`); inequalities `g <= 0` (`INEQ`)
   * otherwise.
   */
  equality: boolean;

  /**
   * The variables it reads (`vars_`); every variable when absent. Its
   * Jacobian is taken in these alone.
   */
  variables?: readonly number[];
}
