/**
 * One native black-and-white coverage read from the delivery mask.
 */
export interface ICountCameraOcclusionPixelsProps {
  /**
   * Full RGBA8 framebuffer, with opaque binary RGB entries.
   */
  bytes: Uint8Array;

  /**
   * Width of the native framebuffer before delivery reduction.
   */
  sampleWidth: number;

  /**
   * Height of the native framebuffer before delivery reduction.
   */
  sampleHeight: number;

  /**
   * Whole native samples along a side of a delivered pixel.
   */
  factor: number;

  /**
   * Whether a later composite pass needs the packed occupancy of this read.
   */
  pack: boolean;

  /**
   * Previously read isolated occupancy, when grading the composite.
   */
  isolated?: Uint8Array;
}
