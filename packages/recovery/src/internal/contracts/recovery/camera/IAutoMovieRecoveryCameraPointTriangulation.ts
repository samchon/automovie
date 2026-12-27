import type {
  IAutoMovieRecoveryCameraPointTriangulationResultValue,
} from "./IAutoMovieRecoveryCameraPointTriangulationResultValue";

/**
 * Callable triangulation of one calibrated observation pair in first-camera
 * axes and the supplied translation scale.
 */

export namespace IAutoMovieRecoveryCameraPointTriangulation {
  /**
   * Input `pose` of the operation: Transform measured pixels through the
   * inverse charts, then solve the original four-row homogeneous design for
   * cameras `[I | 0]` and `[R | t]`.
   */
  export interface IPose {
    /**
     * Nine row-major coefficients rotating the first camera coordinates into
     * the second.
     */
    rotation: readonly number[];

    /**
     * Additive second-camera translation whose length sets the reconstruction
     * scale.
     */
    translation: readonly [number, number, number];
  }

  /**
   * Result of the operation: Transform measured pixels through the inverse
   * charts, then solve the original four-row homogeneous design for cameras `[I
   * | 0]` and `[R | t]`.
   */
  export type IResult =
    IAutoMovieRecoveryCameraPointTriangulationResultValue | null;
}
