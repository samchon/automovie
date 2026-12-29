import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { readLever } from "./readLever";
import { turnDirection } from "./turnDirection";
import { turnsInItself } from "./turnsInItself";
import { upperHalf } from "./upperHalf";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

/**
 * Bound the acceleration of every point of a part's hull, seen from a link that carries
 * it.
 *
 * From the part outward to the carrier the speed and the acceleration of a point seen
 * from a joint gain those of its slide, the acceleration `2 o v` of a point that moves
 * in a turning frame, and `(o' + o²) lever` of the turn itself. When the part
 * {@link turnsInItself} by the first turn, it is taken as one that does not turn there, so
 * only its centre has a lever.
 *
 * Returns `-1` when any input bound is negative or NaN, and `Infinity` when any
 * contributing rate or move bound is infinite (e.g. across a rate discontinuity),
 * never collapsing `Infinity * 0` to `NaN`.
 *
 * @param moves The ways of all links over the span, as for {@link boundPartTravel}.
 * @param rates Four numbers for each link: greatest speed and acceleration of its
 *   slides, and of its turns.
 */
export function boundPartBend(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  part: IClearancePart,
  common: number,
  first: Float64Array,
  last: Float64Array,
  moves: Float64Array,
  rates: Float64Array,
  scratch: Float64Array,
  turnsCheck?: (link: number, part: IClearancePart, places: Float64Array) => boolean,
): number {
  const { link: outer, ball, solids } = part;
  // Pure world-fixed terrain/ground has zero world acceleration regardless of link motion.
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
  let speed: number = 0;
  let bend: number = 0;
  let turned: boolean = false;
  for (let link: number = outer; link !== common; link = links[link]!.parent) {
    const slide: number = moves[3 * link]!;
    const turn: number = moves[3 * link + 1]!;
    const offset: number = moves[3 * link + 2]!;
    const slideSpeed: number = rates[4 * link]!;
    const slideBend: number = rates[4 * link + 1]!;
    const turnSpeed: number = rates[4 * link + 2]!;
    const turnBend: number = rates[4 * link + 3]!;
    if (
      !(
        slide >= 0 &&
        turn >= 0 &&
        offset >= 0 &&
        slideSpeed >= 0 &&
        slideBend >= 0 &&
        turnSpeed >= 0 &&
        turnBend >= 0
      )
    )
      return -1;
    // Across a rate discontinuity callers supply infinite bend rates; fail closed immediately
    // rather than multiplying `Infinity * 0` into `NaN`.
    if (
      slideBend === Infinity ||
      turnBend === Infinity ||
      slideSpeed === Infinity ||
      turnSpeed === Infinity ||
      slide === Infinity ||
      turn === Infinity ||
      offset === Infinity
    )
      return Infinity;
    // A slide after the turn moves in the turning frame, one before it does not.
    const after: boolean = offset > 0;
    if (after) {
      speed = upperSum(speed, slideSpeed);
      bend = upperSum(bend, slideBend);
    }
    if (turnSpeed > 0 || turnBend > 0) {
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
      const span: number = !turned && inner === 0 &&
          (link === outer
            ? part.spins
            : turnsCheck !== undefined
              ? turnsCheck(link, part, first)
              : turnsInItself(links, link, part, first, scratch))
        ? 0
        : part.span;
      turned = true;
      const avgLever: number = first === last || link === outer
        ? readLever(links[link]!, link, outer, first, x0, y0, z0, scratch, bx, by, bz)
        : upperSum(
            upperHalf(readLever(links[link]!, link, outer, first, x0, y0, z0, scratch, bx, by, bz)),
            upperHalf(readLever(links[link]!, link, outer, last, x1, y1, z1, scratch, bx, by, bz)),
          );
      const near: number = upperSum(
        upperSum(avgLever, first === last ? inner : upperHalf(inner)),
        offset,
      );
      const reach: number = upperSum(near, span);
      const coriolis: number = upperProduct(upperProduct(2, turnSpeed), speed);
      const angularAcc: number = upperSum(
        turnBend,
        upperProduct(turnSpeed, turnSpeed),
      );
      bend = upperSum(bend, upperSum(coriolis, upperProduct(angularAcc, reach)));
      speed = upperSum(speed, upperProduct(turnSpeed, reach));
      inner = upperSum(inner, upperProduct(near, turn));
    }
    inner = upperSum(inner, slide);
    if (after) continue;
    speed = upperSum(speed, slideSpeed);
    bend = upperSum(bend, slideBend);
  }
  return bend >= 0 ? bend : -1;
}
