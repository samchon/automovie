/**
 * A meeting missed because the two acting shoulders stand nearer than the
 * distance at which the two chests touch.
 */
export interface IHandshakeChestsMiss {
  /** The bound missed. */
  bound: "chests";

  /** The horizontal distance between the two acting shoulders, metres. */
  gap: number;

  /** The shoulder distance at which the two chests touch, metres. */
  chests: number;
}
