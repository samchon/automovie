/** One outline of a coverage image, in pixels from the image's upper left corner. */
export interface IRecoveryCoverageOutline {
  /** Connected foreground region that the outline bounds. */
  part: number;

  /** Whether the outline bounds a hole of its part. */
  hole: boolean;

  /** Whether the outline ends at the frame, where the picture cuts the part. */
  cropped: boolean;

  /**
   * Image points in order, with the foreground on the left as the picture is
   * seen. A closed outline does not repeat its first point.
   */
  points: [number, number][];

  /** Standard deviation of each point along its pixel edge, in pixels. */
  errors: number[];
}
