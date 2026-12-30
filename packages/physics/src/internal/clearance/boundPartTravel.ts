import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { readLever } from "./readLever";
import { turnDirection } from "./turnDirection";
import { turnsInItself } from "./turnsInItself";
import { upperHalf } from "./upperHalf";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

/**
 * Bound the way of every point of a part, seen from a link that carries it.
 *
 * Seen from a joint, the centre of the part moves only by the joints further out. A
 * distance that changes by at most `inner` stays below half of the sum of its two ends
 * and `inner`. A turn moves a point by its lever times the angle at most, and a point
 * beside the centre by its distance from it times all angles. The first turn is left out
 * of these when the part {@link turnsInItself}: a shape that covers the same points is no
 * nearer to anything.
 *
 * @param common The link from which it is seen, or -1.
 * @param first All places at one end of the span.
 * @param last All places at its other end. The same array where only a middle is known:
 *   then the lever takes all of `inner`.
 * @param moves Three numbers for each link: metres of its slides, radians of its turns,
 *   and the distance of its origin from the point about which it turns.
 * @param change Extra radius for a supplied changing shape. Its symmetry need not
 *   match the static link, even at zero local shape travel.
 */
export function boundPartTravel(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  part: IClearancePart,
  common: number,
  first: Float64Array,
  last: Float64Array,
  moves: Float64Array,
  scratch: Float64Array,
  turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
  change?: number,
): number {
  const { link: outer, ball, solids } = part;
  // Pure world-fixed terrain/ground does not move with its link pose (avoiding infinite radius * turn).
  if (
    solids.length > 0 &&
    solids.every(
      (s) =>
        s.type === "ground" ||
        (s.type === "surface" && s.solid.kind === "terrain"),
    )
  )
    return 0;
  let localRead: boolean = false;
  let bx: number = 0, by: number = 0, bz: number = 0;
  let placed: boolean = false;
  let x0: number = 0, y0: number = 0, z0: number = 0;
  let x1: number = 0, y1: number = 0, z1: number = 0;
  let inner: number = 0;
  let turns: number = 0;
  for (let link: number = outer; link !== common; link = links[link]!.parent) {
    const slide: number = moves[3 * link]!;
    const turn: number = moves[3 * link + 1]!;
    const offset: number = moves[3 * link + 2]!;
    if (slide >= 0 && turn >= 0 && offset >= 0) {
      // Without a bound anywhere there is none of the whole way.
      if (slide === Infinity || turn === Infinity || offset === Infinity)
        return Infinity;
    } else return -1;
    if (turn === 0) {
      inner = upperSum(inner, slide);
      continue;
    }
    if (!localRead) {
      bx = ball[0]!;
      by = ball[1]!;
      bz = ball[2]!;
      localRead = true;
    }
    if (link !== outer && !placed) {
      turnDirection(first, 7 * outer, 1, bx, by, bz, scratch);
      x0 = scratch[0]!;
      y0 = scratch[1]!;
      z0 = scratch[2]!;
      if (first === last) {
        x1 = x0;
        y1 = y0;
        z1 = z0;
      } else {
        turnDirection(last, 7 * outer, 1, bx, by, bz, scratch);
        x1 = scratch[0]!;
        y1 = scratch[1]!;
        z1 = scratch[2]!;
      }
      placed = true;
    }
    const avgLever: number = first === last || link === outer
      ? readLever(links[link]!, link, outer, first, x0, y0, z0, scratch, bx, by, bz)
      : upperSum(
          upperHalf(readLever(links[link]!, link, outer, first, x0, y0, z0, scratch, bx, by, bz)),
          upperHalf(readLever(links[link]!, link, outer, last, x1, y1, z1, scratch, bx, by, bz)),
        );
    const lever: number = upperSum(
      upperSum(avgLever, first === last ? inner : upperHalf(inner)),
      offset,
    );
    // Up to here nothing has moved the part against this link, so its shape may stay.
    if (
      inner > 0 ||
      turns > 0 ||
      change !== undefined ||
      !(link === outer
        ? part.spins
        : turnsCheck !== undefined
          ? turnsCheck(link, part, first)
          : turnsInItself(links, link, part, first, scratch))
    )
      turns = upperSum(turns, turn);
    const arc: number = upperProduct(lever, turn);
    inner = upperSum(inner, upperSum(slide, arc));
  }
  // A ground has no end and never turns.
  if (turns === 0) return inner >= 0 ? inner : -1;
  const radius: number = change === undefined ? ball[3]! : upperSum(ball[3]!, change);
  const spin: number = upperProduct(radius, turns);
  const total: number = upperSum(inner, spin);
  return total >= 0 ? total : -1;
}
