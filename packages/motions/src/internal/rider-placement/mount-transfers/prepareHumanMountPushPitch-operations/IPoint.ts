/**
 * A point in the knee's plane, metres from the hip along the leg (`x`) and
 * toward the pole (`y`).
 */
export interface IPoint {
  /**
   * Along the leg.
   */
  x: number;

  /**
   * Toward the pole.
   */
  y: number;
}
