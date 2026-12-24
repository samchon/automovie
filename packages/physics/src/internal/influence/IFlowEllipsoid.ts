/** What a fluid does to an ellipsoid along and about its own axes. */
export interface IFlowEllipsoid {
  /** Slow resistance against a speed along each axis, metres. Times the viscosity. */
  readonly resists: readonly [number, number, number];

  /** Slow resistance against a turning about each axis, cubic metres. */
  readonly brakes: readonly [number, number, number];

  /** Mass that moves along with a way along each axis, cubic metres. Times the density. */
  readonly follows: readonly [number, number, number];

  /** Moment of inertia that turns along about each axis, metres to the fifth power. */
  readonly turns: readonly [number, number, number];
}
