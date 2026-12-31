/** The mass of a body over its flight. */
export interface IFlightBody {
  /** Whether it keeps its shape and nothing moves inside it. */
  readonly firm: boolean;

  /** Whether nothing inside it moves between two seconds. */
  readonly stands: (start: number, end: number) => boolean;

  /** Rising seconds at which the law of its shape changes. At the first and the last one its rates jump. */
  readonly seconds?: readonly number[];

  /** The offset of the centre in root axes is cubic between shape knots. */
  readonly cubicCentre?: boolean;

  /** Bound how the centre moves in the frame of the root over a time. */
  readonly boundCentre?: (from: number, to: number) => {
    /** Metres per second, rounded up. */
    readonly speed: number;

    /** Size of the rate of that between the seconds of the shape, metres per second squared, rounded up. */
    readonly acceleration: number;
  };

  /**
   * Bound how the shape changes over a time without one of `seconds` inside, each number rounded up. Absent, nothing is known of a
   * shape that does not stand.
   */
  readonly boundRates?: (from: number, to: number) => {
    /** Greatest size of the Taylor coefficients of the centre from the first order on. It has no higher ones. */
    readonly centre: readonly [number, number, number];

    /** Greatest size of the first two Taylor coefficients of the inertia, as the root of the sum of the squares of its nine numbers. */
    readonly inertia: readonly [number, number];
  };

  /**
   * Write fifteen numbers in the frame of the root: the centre of mass and its rate, xx,
   * yy, zz, yz, zx, xy of the inertia about it, and the angular momentum of the parts. Where the rates
   * jump, those behind the second count unless the incoming side is requested.
   */
  readonly read: (second: number, out: Float64Array, side?: "left" | "right") => void;
}
