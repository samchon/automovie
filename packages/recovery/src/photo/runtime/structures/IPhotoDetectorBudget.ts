/**
 * Limits on one photo.
 *
 * The file size is checked before decoding. The browser still decodes the
 * whole photo once; the pixel budget then bounds every image the detectors
 * read from it.
 */
export interface IPhotoDetectorBudget {
  /**
   * Largest accepted file, bytes.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  bytes: number;

  /**
   * Most pixels of the working image and of the face crop. A larger photo or
   * region is shrunk to fit, keeping its aspect.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  pixels: number;
}
