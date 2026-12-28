import type {
  IAutoMovieRecoveryCameraRelativePose,
} from "./IAutoMovieRecoveryCameraRelativePose";

/** Another motion that explains a camera pair and passes every check. */
export interface IAutoMovieRecoveryCameraPairAlternative {
  /** Rotation and unit-baseline translation in the first camera's frame. */
  pose: IAutoMovieRecoveryCameraRelativePose;

  /** Number of tentative pairs within the epipolar threshold. */
  inliers: number;

  /** Median two-sided mean point-to-line distance of those pairs, in pixels. */
  medianSymmetricPointLinePx: number;
}
