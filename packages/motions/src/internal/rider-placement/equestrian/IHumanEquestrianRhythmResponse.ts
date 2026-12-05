/**
 * The rider's response.
 */
export interface IHumanEquestrianRhythmResponse {
  /**
   * The saddle's pitch, degrees.
   */
  pitch: number;

  /**
   * The saddle's roll, degrees.
   */
  roll: number;

  /**
   * The two-point rise, 0 to 1.
   */
  rise: number;

  /**
   * The flight's fold, 0 to 1.
   */
  airborne: number;

  /**
   * The look's turn, 0 to 1.
   */
  turn: number;
}
