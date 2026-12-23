/** The scale the lengths of a part were read at. */
export type IPhotoPartScale = IPhotoPartScale.IMeasured | IPhotoPartScale.IAssumed;

export namespace IPhotoPartScale {
  /** A scale the photo supplied at the part. */
  export interface IMeasured {
    type: "measured";

    /**
     * Millimetres per photo pixel.
     *
     * @exclusiveMinimum 0
     */
    mmPerPixel: number;
  }

  /** A known length that stands in for a scale. Every estimate is a proportion of it. */
  export interface IAssumed {
    type: "assumed";

    /** The measure of the known length. */
    field: string;

    /** The known length in millimetres. */
    length: number;

    /**
     * Millimetres per photo pixel that the length implies.
     *
     * @exclusiveMinimum 0
     */
    mmPerPixel: number;
  }
}
