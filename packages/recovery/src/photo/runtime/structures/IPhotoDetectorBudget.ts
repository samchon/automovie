/**
 * Limits on one photo.
 *
 * The file size is checked before decoding. The browser still decodes the
 * whole photo once; the pixel budget then bounds every image the detectors
 * read from it. The host states what its device can hold: a decoded pixel
 * takes 4 bytes, and a TensorFlow.js copy of an image 12 more per pixel.
 */
export interface IPhotoDetectorBudget {
  /**
   * Largest accepted file, bytes. Any length when absent.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  bytes?: number;

  /**
   * Most pixels of the working image and of each region. A larger one is
   * shrunk to fit, keeping its aspect, and each instance reports the scale.
   * When absent, each detector gets the pixels its model set states.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  pixels?: number;
}
