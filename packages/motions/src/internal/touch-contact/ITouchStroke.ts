/** How one kind of touch moves on its region and how long it stays. */
export interface ITouchStroke {
  /** The lift off the surface, a share of the hand's length; none when absent. */
  lift?: number;

  /** The travel along the surface, a share of the hand's length; none when absent. */
  travel?: number;

  /** Seconds of one repetition; the kind rests still without this and `speed`. */
  seconds?: number;

  /** The travel's pace in place of `seconds`, metres per second. */
  speed?: number;

  /** Extra flexion of every finger joint, degrees; none when absent. */
  curl?: number;

  /** Repetitions unless the author gives them. */
  count: number;

  /** The usual dwell after the repetitions, seconds. */
  hold: number;
}
