import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotPiece } from "./IHumanKnotPiece";

/**
 * The pieces a curve's holds split it into: every interior knot with a dwell
 * ends one piece and starts the next. The first and the last knot's dwells
 * are holds before and after the movement and split nothing.
 * Parameter knots: The curve's knots, in order.
 * Returns: Its pieces in order; none for fewer than two knots.
 */
export function splitHumanKnots(
  knots: readonly IHumanKnot[],
): IHumanKnotPiece[] {
  const out: IHumanKnotPiece[] = [];
  let first: number = 0;
  for (let k: number = 1; k < knots.length; ++k)
    if (k === knots.length - 1 || knots[k]!.dwell > 0) {
      out.push({ first, last: k });
      first = k;
    }
  return out;
}
