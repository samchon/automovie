/** A loose coordinate that keeps its value while another one is outside of a range. */
export interface ILooseLatch {
  /** Number of the pose in which both stand. */
  readonly pose: number;

  /** Number of the coordinate among those of the loose joints. */
  readonly number: number;

  /** The coordinate that frees it, as the rig numbers it. */
  readonly by: number;

  /** Least value of that one at which it may move. */
  readonly least: number;

  /** Greatest one. */
  readonly most: number;
}
