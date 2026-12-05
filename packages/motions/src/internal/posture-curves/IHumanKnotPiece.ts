/**
 * A movement between two holds of a knotted curve: the knots from `first` to
 * `last`, at rest at both, with no hold inside.
 */
export interface IHumanKnotPiece {
  /**
   * The index of the piece's first knot.
   */
  first: number;

  /**
   * The index of its last knot, greater than `first`.
   */
  last: number;
}
