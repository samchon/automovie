/** Homographies from the board to a straight picture, with their errors in measured pixels. */
export interface IRecoveryPhotoChart {
  /** Fit the corners with the given indices and measure all of them. */
  fit(
    indices: readonly number[],
  ): { homography: readonly number[]; errors: readonly number[] } | null;
}
