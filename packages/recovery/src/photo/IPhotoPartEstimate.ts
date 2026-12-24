/** One measured field of a part. */
export interface IPhotoPartEstimate {
  /** Path of the measure in the parameters it belongs to. */
  field: string;

  /** Millimetres. */
  value: number;

  /**
   * Share of the length that the photo shows, 1 where it lies in the picture.
   * An error of the marks grows by its inverse.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  foreshortening: number;

  /** Whether a correction supplied the length. */
  learned?: boolean;
}
