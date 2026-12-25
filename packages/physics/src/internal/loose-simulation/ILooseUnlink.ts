/** A loose joint that a known cut opens. */
export interface ILooseUnlink {
  /** Number of the joint among those that are moved here. */
  readonly joint: number;

  /** Second at which the cut is there. */
  readonly second: number;

  /** Number of the statement. */
  readonly statement: number;
}
