/**
 * One edge between foreground and background in a calibrated view. A silhouette
 * can have any number of parts, holes and edges that the picture cuts.
 */
export interface IAutoMovieRecoveryImageOutline {
  /**
   * Index of the connected foreground part that the outline bounds. The outer
   * outlines and the holes of one part share it.
   *
   * @type int64
   * @minimum 0
   */
  part: number;

  /** Whether the outline bounds a hole of its part. */
  hole: boolean;

  /**
   * Whether the outline ends at the frame of the picture. A cropped outline is
   * an open curve. The part continues beyond its ends unseen.
   */
  cropped: boolean;

  /**
   * Points along image U and physical Y in millimetres, with the foreground on
   * the left when U points right and Y up. A closed outline does not repeat its
   * first point.
   */
  pointsMm: [number, number][];

  /**
   * Standard deviation of each point along the line between the two pixel
   * centres that it lies between, in millimetres. It covers the resolution of
   * the pixel values, not a wrong background or calibration.
   */
  errorsMm: number[];
}
