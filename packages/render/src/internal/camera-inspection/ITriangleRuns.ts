/** The boxes of a geometry's triangle runs, with what they were read from. */
export interface ITriangleRuns {
  /** Position numbers and how often they had been marked as changed. */
  readonly positions: ArrayLike<number>;
  readonly positionsVersion: number;

  /** Index numbers and their version, absent for consecutive vertices. */
  readonly indices: ArrayLike<number> | null;
  readonly indicesVersion: number | undefined;

  /** The drawn places of the index buffer. */
  readonly start: number;
  readonly end: number;

  /** Three minima and three maxima for each run, or null for a single run. */
  readonly boxes: Float64Array | null;
}
