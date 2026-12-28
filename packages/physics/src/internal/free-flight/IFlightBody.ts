/** The mass of a body over its flight. */
export interface IFlightBody {
  /** Whether it keeps its shape and nothing moves inside it. */
  readonly firm: boolean;

  /** Whether nothing inside it moves between two seconds. */
  readonly stands: (start: number, end: number) => boolean;

  /** Bound the root-relative speed of the centre over a stored shape curve. */
  readonly centreSpeed?: (from: number, to: number) => number;

  /**
   * Write fifteen numbers in the frame of the root: the centre of mass and its rate, xx,
   * yy, zz, yz, zx, xy of the inertia about it, and the angular momentum of the parts.
   */
  readonly read: (second: number, out: Float64Array) => void;
}
