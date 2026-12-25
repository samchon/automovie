/** One coordinate whose value others give, as long as at least one of them is loose. */
export interface ILooseRelation {
  /** Number of the pose in which it holds. */
  readonly pose: number;

  /** Every coordinate that it reads or gives, as the rig numbers them. */
  readonly coordinates: readonly number[];

  /**
   * Whether what pushes the follower stays with the link that carries it, so that nothing of it
   * reaches those that lead.
   */
  readonly bears: boolean;

  /**
   * Read what it asks at a pose.
   *
   * @param values Value of each coordinate in its own unit.
   * @param step How far each of them went in this step, which decides between two slopes at a corner.
   */
  readonly read: (
    values: Float64Array,
    step: Float64Array,
  ) => ILooseRelation.IReading;
}
export namespace ILooseRelation {
  /** What a relation asks of a pose. */
  export interface IReading {
    /** The coordinate that follows. */
    readonly follower: number;

    /** The value that it has to have. */
    readonly value: number;

    /** Change of that value for one unit of each coordinate that leads. */
    readonly slopes: readonly ISlope[];
  }

  /** Change for one unit of one coordinate, in the units of the rig. */
  export interface ISlope {
    readonly coordinate: number;

    readonly slope: number;
  }
}
