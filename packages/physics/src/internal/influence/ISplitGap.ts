/**
 * How far a force or a moment can differ between two states of a body at one second.
 *
 * It goes from the first state to the place and attitude of the second one with the speeds of the first, and from there to the
 * speeds of the second.
 */
export interface ISplitGap {
  /** Greatest size of the change through the place and the attitude. */
  readonly placed: number;

  /** Greatest size of the change through the speeds. */
  readonly sped: number;

  /** What is left of the change through the speeds after a loss is taken off, which works against the change of the speeds. */
  readonly driven: number;
}
