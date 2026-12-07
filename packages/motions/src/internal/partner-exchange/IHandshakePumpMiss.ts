/**
 * A meeting missed because, at the bottom of the pump, a palm lies beyond
 * what its arm reaches.
 */
export interface IHandshakePumpMiss {
  /** The bound missed. */
  bound: "pump";

  /** The horizontal distance between the two acting shoulders, metres. */
  gap: number;

  /** The partner whose palm misses: 0 the first, 1 the second. */
  partner: 0 | 1;

  /** The palm's distance from its shoulder, metres. */
  distance: number;

  /** The reach of that arm with the elbow flexed `flexed` degrees, metres. */
  reach: number;

  /** The elbow flexion the reach is read at, degrees. */
  flexed: number;
}
