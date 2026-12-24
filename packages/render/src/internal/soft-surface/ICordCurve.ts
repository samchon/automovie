/** Points in order along a cord, with the radius at each. */
export interface ICordCurve {
  /** Coordinates x, y, z of each point, metres. */
  readonly points: readonly number[];

  /** Radius at each point, metres. */
  readonly radii: readonly number[];

  /** Whether the last point is the first again. */
  readonly closed: boolean;
}
