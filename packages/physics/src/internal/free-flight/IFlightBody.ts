/** The mass of a body over its flight. */
export interface IFlightBody {
  /** Kilograms, or `null` when it is unknown. */
  readonly mass: number | null;

  /** Whether it keeps its shape and nothing moves inside it. */
  readonly firm: boolean;

  /**
   * Write fifteen numbers in the frame of the root: the centre of mass and its rate, xx,
   * yy, zz, yz, zx, xy of the inertia about it, and the angular momentum of the parts.
   */
  readonly read: (second: number, out: Float64Array) => void;
}
