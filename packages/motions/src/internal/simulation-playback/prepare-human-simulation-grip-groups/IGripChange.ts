/** One grip opening or closing at a change step. */
export interface IGripChange {
  /** The gripping performer's place among the simulated performers. */
  gripper: number;

  /** The gripped performer's place among them. */
  gripped: number;

  /** One grip more at the step, or one fewer. */
  delta: 1 | -1;
}
