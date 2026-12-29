import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { placePoint } from "./placePoint";
import { readLever } from "./readLever";
import { turnsInItself } from "./turnsInItself";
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
  let placed: boolean = false;
  let x0: number = 0, y0: number = 0, z0: number = 0;
  let x1: number = 0, y1: number = 0, z1: number = 0;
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
      inner = upperSum(inner, slide);
      continue;
    }
    if (!placed) {
      placePoint(first, 7 * outer, ball, 0, scratch);
      x0 = scratch[0]!;
      y0 = scratch[1]!;
      z0 = scratch[2]!;
      if (first === last) {
        x1 = x0;
        y1 = y0;
        z1 = z0;
      } else {
        placePoint(last, 7 * outer, ball, 0, scratch);
        x1 = scratch[0]!;
        y1 = scratch[1]!;
        z1 = scratch[2]!;
      }
      placed = true;
    }
    const avgLever: number = upperSum(
      readLever(links[link]!, link, first, x0, y0, z0, scratch) / 2,
      readLever(links[link]!, link, last, x1, y1, z1, scratch) / 2,
    );
    const lever: number = upperSum(
      upperSum(avgLever, share * inner),
      offset,
    );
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
      turns = upperSum(turns, turn);
    const arcRaw: number = lever * turn;
    const arc: number =
      arcRaw === 0 || arcRaw === Infinity
        ? arcRaw
        : AutoMovieGeometryMath.adjacentFloat64(arcRaw, true);
    inner = upperSum(inner, upperSum(slide, arc));
  }
  // A ground has no end and never turns.
  if (turns === 0) return inner >= 0 ? inner : -1;
  const spinRaw: number = ball[3]! * turns;
  const spin: number =
    spinRaw === 0 || spinRaw === Infinity
      ? spinRaw
      : AutoMovieGeometryMath.adjacentFloat64(spinRaw, true);
  const total: number = upperSum(inner, spin);
  return total >= 0 ? total : -1;
}
