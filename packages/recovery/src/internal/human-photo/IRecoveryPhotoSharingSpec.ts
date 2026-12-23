/**
 * Multi-person, multi-frame, multi-view parameter sharing declaration `(P, F, U)`.
 *
 * Follows google/GNM commit 786bc242b0c3 (Apache-2.0),
 * `gnm/prediction/fitter/parameters.py:34-490`:
 * - `P` (person): identity/shape parameters shared across all frames and views.
 * - `F` (frame): pose/expression parameters shared across simultaneous views of one frame.
 * - `U` (unshared): camera intrinsics/extrinsics distinct per view (or per view and frame).
 */
export interface IRecoveryPhotoSharingSpec {
  /** Number of distinct persons `P` (>= 1). */
  readonly persons: number;
  /** Number of temporal frames `F` (>= 1). */
  readonly frames: number;
  /** Number of camera views `U` (>= 1). */
  readonly views: number;
  /** Declared axis counts `[P, F, U]` for person-shared identity parameters (expected `[persons, 1, 1]`). */
  readonly identityAxes: readonly [number, number, number];
  /** Declared axis counts `[P, F, U]` for frame-shared pose/expression parameters (expected `[persons, frames, 1]`). */
  readonly frameAxes: readonly [number, number, number];
  /** Declared axis counts `[P, F, U]` for view-specific camera parameters (expected `[1, 1 | frames, views]`). */
  readonly cameraAxes: readonly [number, number, number];
}
