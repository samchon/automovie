/** One silhouette of a fixed object and the camera that took it. */
export interface IAutoMovieRecoveryHullView {
  /** Name of the view, used by findings. */
  id: string;

  /**
   * Pixel width of the silhouette.
   *
   * @minimum 1
   */
  width: number;

  /**
   * Pixel height of the silhouette.
   *
   * @minimum 1
   */
  height: number;

  /**
   * Row-major share of each pixel that the object covers, from 0 to 1. Parts,
   * holes and soft edges are kept, and the edge lies at one half.
   */
  coverage: ArrayLike<number>;

  /**
   * Row-major 3 by 4 projection of the common millimetre frame. It takes
   * `[x, y, z, 1]` to `[U, V, W]`, and the picture shows the point at column
   * `U / W` and row `V / W` in pixel-edge coordinates when `W` is positive. A
   * pinhole camera is its calibration matrix times its pose. A parallel camera
   * has the last row `[0, 0, 0, 1]`.
   *
   * @minItems 12
   * @maxItems 12
   */
  projection: number[];
}
