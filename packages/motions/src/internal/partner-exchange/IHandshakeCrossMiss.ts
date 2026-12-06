/**
 * A meeting missed because the two acting shoulders stand so near that the
 * arms pass each other.
 */
export interface IHandshakeCrossMiss {
  /** The bound missed. */
  bound: "cross";

  /** The horizontal distance between the two acting shoulders, metres. */
  gap: number;
}
