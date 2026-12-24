/** What is known beside the photos of a subject, and how long to search. */
export interface IPhotoSubjectOptions {
  /** Measured distances between named points. One of them gives a size to uncalibrated photos. */
  readonly lengths?: readonly IPhotoSubjectOptions.ILength[];

  /**
   * Residual, in standard deviations, from which a mark counts less than its
   * square. Omit where no mark is grossly wrong.
   *
   * @exclusiveMinimum 0
   */
  readonly outlierDeviations?: number;

  /**
   * Largest number of trial steps, 50 as in Ceres Solver. The result says
   * whether it was reached.
   *
   * @type int64
   * @minimum 0
   */
  readonly maxIterations?: number;
}

export namespace IPhotoSubjectOptions {
  export interface ILength {
    readonly from: string;
    readonly to: string;

    /** In the unit of the shape. */
    readonly length: number;

    /**
     * Standard deviation in the same unit.
     *
     * @exclusiveMinimum 0
     */
    readonly deviation: number;
  }
}
