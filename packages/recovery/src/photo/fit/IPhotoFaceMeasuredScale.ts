/** A scale the photo supplied at the face. */
export interface IPhotoFaceMeasuredScale {
  type: "measured";

  /**
   * Millimetres per photo pixel.
   *
   * @exclusiveMinimum 0
   */
  mmPerPixel: number;
}
