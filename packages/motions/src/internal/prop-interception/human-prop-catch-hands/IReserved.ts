/**
 * A reserved hand, by the bones it takes and when.
 */
export interface IReserved {
  /** The film second it is reserved from. */
  start: number;

  /** The film second it is reserved until. */
  end: number;

  /** Whether each bone, by its index, is one of its parts. */
  parts: readonly boolean[];
}
