/*
 * Every TOPP-RA stage's program, solved once (`Seidel::initialize`).
 */
export interface IHumanPathParameterizationStages {
  /*
   * The intervals' lengths (`m_deltas`).
   */
  deltas: number[];

  /*
   * Each stage's rows, the first two reserved for the next stage's bounds.
   */
  rows: [number, number, number][][];

  /*
   * Each stage's lower bounds on (u, x).
   */
  low: [number, number][];

  /*
   * Each stage's upper bounds on (u, x).
   */
  high: [number, number][];
}
