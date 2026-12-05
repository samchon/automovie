/**
 * A knot of a movement curve: a point the curve passes, with its own dwell. A
 * knot with a dwell is reached at rest, held for that many seconds as an
 * explicit interval of the curve, and left from rest, so the movement splits
 * there into pieces, each a rest-to-rest movement in the sense of Flash and
 * Hogan (1985, J. Neurosci. 5(7):1688), with its interior knots passed without
 * stopping.
 */
export interface IHumanKnot {
  /**
   * The point, each coordinate in the curve's own units.
   */
  position: readonly number[];

  /**
   * The hold at the knot, seconds, zero for a knot passed without stopping.
   */
  dwell: number;
}
