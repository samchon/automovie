/**
 * How far a frame can differ between two states of a body at the same second, each number rounded up.
 *
 * Where a time is asked, each number holds at every second of it.
 *
 * The speeds differ by two parts: the one that the other place and attitude of the root make at its first speeds, and the one
 * that its other speeds make at the place that it has then.
 */
export interface IFrameGap {
  /** Metres that are added up at most to place its origin in either state. */
  readonly reach: number;

  /** Greatest speed of its origin in either state, metres per second. */
  readonly speed: number;

  /** Greatest turning speed in either state, radians per second. Infinity where nothing bounds it. */
  readonly turning: number;

  /** Metres between both origins. */
  readonly place: number;

  /** Length of the difference between a unit vector that both turn. 2 where nothing tells it. */
  readonly turn: number;

  /** Difference of the speeds of the origin through the place and attitude of the root, metres per second. */
  readonly drift: number;

  /** The same of the turning speeds, radians per second. Infinity where nothing bounds it. */
  readonly sway: number;

  /** Difference of the speeds of the origin through the speeds of the root, metres per second. */
  readonly slip: number;

  /** The same of the turning speeds, radians per second. Infinity where nothing bounds it. */
  readonly spin: number;
}
