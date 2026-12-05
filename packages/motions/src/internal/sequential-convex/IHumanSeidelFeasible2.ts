/**
 * A feasible two-variable Seidel program (`solveHumanSeidel2`).
 */
export interface IHumanSeidelFeasible2 {
  /**
   * The program is feasible.
   */
  feasible: true;

  /**
   * The optimal variables.
   */
  optvar: [number, number];
}
