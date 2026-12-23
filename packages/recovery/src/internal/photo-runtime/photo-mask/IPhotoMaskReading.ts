/**
 * Colour and bounds of a mask in a working image. Rows and columns include the
 * first and the last opaque pixel of the mask.
 */
export interface IPhotoMaskReading {
  /** Median of each sRGB8 channel, opaque. */
  pixel: Uint8ClampedArray;
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** The mask reaches the edge of the image and may continue outside. */
  cropped: boolean;
  /** Opaque pixels of the mask. */
  count: number;
}
