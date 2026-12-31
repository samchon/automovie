/** A patch that has to press more than it can, wherever the others press. */
export interface IOverloadedPatch {
  /** Number of the patch in the question. */
  readonly patch: number;

  /** Least total force that the balance asks of it, newtons. */
  readonly least: number;

  /** Moment by which all patches together still miss the balance when this one presses its most, newton metres. */
  readonly excess: number;
}
