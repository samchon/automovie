import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Distortion of a lens as a list of coefficients with functions on them.
 *
 * A model moves a normalized camera ray, the direction divided by its depth,
 * before the focal lengths, skew and principal point of the calibration matrix
 * apply. The calibration takes every count from `coefficients`, so a caller can
 * supply a model of its own.
 */
export interface IRecoveryPhotoLensModel {
  /** Name of every coefficient, in the order of their values. */
  readonly coefficients: readonly string[];

  /**
   * Whether straight lines stay straight when every coefficient is zero. The
   * calibration then starts from homographies of the measured pixels. It
   * searches the focal length of any other model first.
   */
  readonly straight: boolean;

  /** Write the distorted ray to `out`. */
  distort(
    x: number,
    y: number,
    values: readonly number[],
    out: AutoMovieVector2Tuple,
  ): void;

  /** Differentiate the distorted ray. */
  differentiate(
    x: number,
    y: number,
    values: readonly number[],
  ): IRecoveryPhotoLensModel.IDerivative;

  /**
   * Lower bound of `e . J e` for every unit vector `e` and the derivative `J` at
   * every ray up to a radius. A positive bound makes the distortion injective
   * on that disk, and its reciprocal bounds the slope of the inverse. Zero
   * means that no positive bound was found.
   */
  slope(radius: number, values: readonly number[]): number;
}
export namespace IRecoveryPhotoLensModel {
  /** Derivatives of the distorted horizontal and vertical coordinates. */
  export interface IDerivative {
    /** By the horizontal and vertical coordinate of the ray, row by row. */
    readonly ray: readonly [number, number, number, number];

    /** By every coefficient, first horizontal, then vertical. */
    readonly coefficients: readonly [readonly number[], readonly number[]];
  }

  /**
   * Models that the package supplies.
   *
   * - `pinhole`: no distortion. The picture must already be corrected.
   * - `brown`: radial `k1`, `k2` and tangential `p1`, `p2`.
   * - `brown-conrady`: `brown` with a third radial coefficient `k3`, for
   *   wide-angle lenses that still keep a flat picture.
   * - `fisheye`: the angle from the axis, not its tangent, times a polynomial with
   *   `k1` to `k4`. It needs rays in front of the camera, so below 90 degrees.
   */
  export type Id = "pinhole" | "brown" | "brown-conrady" | "fisheye";
}
