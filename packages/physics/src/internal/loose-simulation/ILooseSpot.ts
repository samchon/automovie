/** What two solids keep of one point at which they touch. */
export interface ILooseSpot {
  /** Number of the first solid. */
  readonly a: number;

  /** Number of the second solid. */
  readonly b: number;

  /** What makes the point, as in {@link ILooseContact}. */
  readonly id: number;

  /** `touches`, `sticks` when both stay together there, or `passes` while one goes through the other. */
  readonly kind: "touches" | "sticks" | "passes";

  /**
   * How far the first has slid against the second without slipping, in the axes of the
   * second, metres. Of a point that sticks it is its place in the second.
   */
  readonly slip: readonly [number, number, number];

  /** Place of a point that sticks in the first, metres. All 0 else. */
  readonly foot: readonly [number, number, number];
}
