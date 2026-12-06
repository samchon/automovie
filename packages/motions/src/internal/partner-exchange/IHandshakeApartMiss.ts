/**
 * A meeting missed because the two acting shoulders stand at one place.
 */
export interface IHandshakeApartMiss {
  /** The bound missed. */
  bound: "apart";

  /** The horizontal distance between the two acting shoulders, metres. */
  gap: number;
}
