import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { placePoint } from "./placePoint";
import { readLever } from "./readLever";
import { turnsInItself } from "./turnsInItself";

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
  const { link: outer, ball } = part;
  let placed: boolean = false;
  let x0: number = 0, y0: number = 0, z0: number = 0;
  let x1: number = 0, y1: number = 0, z1: number = 0;
  let inner: number = 0;
  let speed: number = 0;
  let bend: number = 0;
  let turned: boolean = false;
  for (let link: number = outer; link !== common; link = links[link]!.parent) {
    const slide: number = moves[3 *
      link]!, turn: number = moves[3 * link +
      1]!, offset: number = moves[3 * link +
      2]!;
    const slideSpeed: number = rates[4 *
      link]!, slideBend: number = rates[4 * link +
      1]!, turnSpeed: number = rates[4 * link +
      2]!, turnBend: number = rates[4 * link +
      3]!;
    // A slide after the turn moves in the turning frame, one before it does not.
    const after: boolean = offset > 0;
    if (after) {
      speed += slideSpeed;
      bend += slideBend;
    }
    if (turnSpeed > 0 || turnBend > 0) {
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
      const span: number = !turned && inner === 0 &&
          (link === outer
            ? part.spins
            : turnsCheck !== undefined
              ? turnsCheck(link, part, first)
              : turnsInItself(links, link, part, first, scratch))
        ? 0
        : part.span;
      turned = true;
      const near: number =
        (readLever(links[link]!, link, first, x0, y0, z0, scratch) +
          readLever(links[link]!, link, last, x1, y1, z1, scratch) +
          inner) / 2 +
          offset;
      bend +=
        2 * turnSpeed * speed + (turnBend +
        turnSpeed * turnSpeed) * (near +
        span);
      speed += turnSpeed * (near + span);
      inner += near * turn;
    }
    inner += slide;
    if (after) continue;
    speed += slideSpeed;
    bend += slideBend;
  }
  return bend;
}
