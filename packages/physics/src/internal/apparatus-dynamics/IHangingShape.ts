/** Mass of a body in one shape, about the level axis it hangs from. */
export interface IHangingShape {
  /**
   * Inertia about the axis, kilogram square metres.
   *
   * @exclusiveMinimum 0
   */
  readonly inertia: number;

  /**
   * Angular momentum about the axis that the change of shape alone gives while
   * the body's frame stays still, kilogram square metres per second.
   */
  readonly momentum: number;

  /**
   * Mass times the distance from the axis to the centre of mass, kilogram
   * metres.
   *
   * @minimum 0
   */
  readonly moment: number;

  /** Radians of the centre of mass from the body's own downward axis, in the sense of the swing. */
  readonly bearing: number;
}
