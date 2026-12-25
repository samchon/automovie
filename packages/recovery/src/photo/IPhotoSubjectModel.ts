import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A model whose parameters are to be found from photos: a chair, a horse, a
 * car, a person. Its owner states the parameters and draws the shape.
 */
export interface IPhotoSubjectModel {
  readonly parameters: readonly IPhotoSubjectModel.IParameter[];

  /**
   * Joint covariance of the parameters that have a prior, in their order and
   * units. Replaces the single deviations, for a population whose measures vary
   * together.
   */
  readonly priorCovariance?: readonly (readonly number[])[];

  /**
   * Build the shape of one set of values. Equal values must give equal shapes.
   *
   * @param values One value for each parameter, within its limits.
   * @param view Zero-based photo, for values that hold in one photo only, such
   *   as a pose. Give these parameters a path of their own for each photo.
   * @returns Null where the values describe no shape.
   */
  readonly evaluate: (
    values: readonly number[],
    view: number,
  ) => IPhotoSubjectModel.IShape | null;
}

export namespace IPhotoSubjectModel {
  /** One unknown of the model. */
  export interface IParameter {
    /** Name of the parameter in its document. */
    readonly path: string;

    /** Where the search starts. */
    readonly start: number;

    /** Smallest allowed value. Omit for none. */
    readonly minimum?: number;

    /** Largest allowed value. Omit for none. */
    readonly maximum?: number;

    /**
     * Smallest change that matters, in the parameter's unit. The search takes
     * its derivatives on this scale.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;

    /** What is known before any photo, such as a population's mean. */
    readonly prior?: {
      readonly mean: number;

      /**
       * Standard deviation.
       *
       * @exclusiveMinimum 0
       */
      readonly deviation: number;
    };
  }

  /** What the photos can be compared with. */
  export interface IShape {
    /** Named points in the unit of the cameras. */
    readonly landmarks: ReadonlyMap<string, Readonly<AutoMovieVector3Tuple>>;

    /** Triangles in the same unit, for outlines. Keep `indices` the same array while the topology is the same. */
    readonly surface?: { readonly positions: ArrayLike<number>; readonly indices: ArrayLike<number> };
  }
}
