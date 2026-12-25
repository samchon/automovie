import type { ILooseCase } from "./ILooseCase";
import type { ILooseWeave } from "./ILooseWeave";
import { findCross } from "./findCross";
import { readFoot } from "./readFoot";

/**
 * Whether the nearest place of a point on a piece counts there, or on the piece beside it.
 *
 * A place at a point that two pieces share would push from both. It counts on the piece that ends there,
 * and only where none of them has a nearer place in its middle.
 *
 * @param point Number of the point that lies on the piece.
 * @param share Share of the piece at which its nearest place is.
 */
export function countsFoot(
  one: Pick<ILooseCase, "cords" | "lengths" | "masses" | "owners" | "pieces">,
  weave: ILooseWeave,
  point: number,
  piece: number,
  share: number,
  places: Float64Array,
): boolean {
  const { around, befores, behinds } = weave.chains;
  function meets(other: number): boolean {
    return other >= 0 &&
      around[point].some((own) => findCross(one, weave, own, other) !== null);
  }
  if (share === 0) return !meets(befores[piece]);
  return share < 1 ||
    !meets(behinds[piece]) ||
    readFoot(one, point, behinds[piece], places).feet[1] === 0;
}
