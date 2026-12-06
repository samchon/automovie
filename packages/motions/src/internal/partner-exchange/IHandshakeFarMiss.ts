/**
 * A meeting missed because, with the upper arms as far forward as they come,
 * the elbows stand farther apart than the two forearms reach.
 */
export interface IHandshakeFarMiss {
  /** The bound missed. */
  bound: "far";

  /** The horizontal distance between the two acting shoulders, metres. */
  gap: number;

  /** The distance between the two elbows, metres. */
  elbows: number;

  /** The two forearms' joint reach, metres. */
  forearms: number;
}
