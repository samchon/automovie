import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { placePoint } from "./placePoint";
import { readLever } from "./readLever";
import { turnsInItself } from "./turnsInItself";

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
): number {
  const { link: outer, ball } = part;
  placePoint(first, 7 * outer, ball, 0, scratch);
  const x0: number = scratch[0]!, y0: number = scratch[1]!, z0: number = scratch[2]!;
  placePoint(last, 7 * outer, ball, 0, scratch);
  const x1: number = scratch[0]!, y1: number = scratch[1]!, z1: number = scratch[2]!;
  const share: number = first === last ? 1 : 0.5;
  let inner: number = 0;
  let turns: number = 0;
  for (let link: number = outer; link !== common; link = links[link]!.parent) {
    const slide: number = moves[3 *
      link]!, turn: number = moves[3 * link +
      1]!, offset: number = moves[3 * link +
      2]!;
    if (slide >= 0 && turn >= 0 && offset >= 0) {
      // Without a bound anywhere there is none of the whole way.
      if (slide === Infinity || turn === Infinity || offset === Infinity)
        return Infinity;
    } else return -1;
    if (turn === 0) {
      inner += slide;
      continue;
    }
    const lever: number =
      (readLever(links[link]!, link, first, x0, y0, z0, scratch) +
        readLever(links[link]!, link, last, x1, y1, z1, scratch)) / 2 +
      share * inner + offset;
    // Up to here nothing has moved the part against this link, so its shape may stay.
    if (
      inner > 0 ||
      turns > 0 ||
      !(link === outer
        ? part.spins
        : turnsCheck !== undefined
          ? turnsCheck(link, part, first)
          : turnsInItself(links, link, part, first, scratch))
    )
      turns += turn;
    inner += slide + lever * turn;
  }
  // A ground has no end and never turns.
  const total: number = turns === 0 ? inner : inner + ball[3]! * turns;
  return total >= 0 ? total : -1;
}
