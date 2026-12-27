/**
 * One occupied silhouette row in the supplied camera. Store its center Y and
 * the two outer foreground pixel-cell edges in millimetres. An edge that the
 * frame of the picture cuts off is null.
 */
export interface IAutoMovieRecoveryImageObservationRow {
  /** Finite Y coordinate of the occupied pixel-row center, in millimetres. */
  yMm: number;

  /**
   * Finite lower occupied pixel-cell edge along positive image U, in
   * millimetres, or null when the foreground reaches the first column.
   */
  lowerMm: number | null;

  /**
   * Finite upper occupied pixel-cell edge along positive image U, in
   * millimetres, or null when the foreground reaches the last column. Greater
   * than lowerMm.
   */
  upperMm: number | null;

  /**
   * Count of separate foreground intervals in the row. More than one means a
   * hole, a second part or a concave edge between the outer edges.
   *
   * @type int64
   * @minimum 1
   */
  runs: number;
}
