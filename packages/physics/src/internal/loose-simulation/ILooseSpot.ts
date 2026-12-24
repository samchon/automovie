/** What two solids keep of one point at which they touch. */
export interface ILooseSpot {
  /** Number of the first solid. */
  readonly a: number;

  /** Number of the second solid. */
  readonly b: number;

  /** What makes the point, as in {@link ILooseContact}. */
  readonly id: number;

  /**
   * `touches`, `sticks` when both stay together there, `passes` while one goes through the
   * other, `lies` when both overlap by no more than they may and do not press, `rolls` for what
   * holds back the turn of the whole pair, or `side` for a corner whose side of an open surface
   * is known, whose number is the id.
   */
  readonly kind: "touches" | "sticks" | "passes" | "lies" | "rolls" | "side";

  /**
   * How far the first has slid against the second without slipping, in the axes of the
   * second, metres. Of a point that sticks it is its place in the second, and of what rolls the
   * turn that is held, radians. Of a side its first number is 1 when the corner lies behind the
   * surface.
   */
  readonly slip: readonly [number, number, number];

  /**
   * Place of a point that sticks in the first, metres. Of a point of a measured layer it is its
   * place in the second, and of a side its place in the surface. All 0 else.
   */
  readonly foot: readonly [number, number, number];

  /** Metres by which both overlap there without a push, from the begin or from an impact. */
  readonly sunk: number;

  /** Whether the friction of a touch in motion counts there from now on. Of what rolls it is that against the spin. */
  readonly slides: boolean;
}
