import { upperSum } from "../clearance/upperSum";
import { writeBallBox } from "../free-flight/writeBallBox";
import type { ILooseCase } from "./ILooseCase";
import { placeLooseLinks } from "./placeLooseLinks";

/**
 * Enclose every solid, point and piece in a box along the axes of the world, in the order of
 * {@link ILooseCase.links}. The box of a solid is wider by its clearance, so what comes that near is found.
 *
 * What no ball encloses, such as a ground, and what no distance can be read of have a box without
 * an end, so that a search over the boxes leaves none of them out. A discarded link
 * has an empty box even when its declaration carried a fault.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param given Where all of them are at this second, from {@link placeLooseLinks}. Absent, it is read here.
 * @param count Number of leading links to enclose. Wall queries use only the solids.
 */
export function boundLooseLinks(
  one: ILooseCase,
  places: Float64Array,
  states: Float64Array,
  second: number,
  given?: Float64Array,
  count?: number,
): Float64Array {
  const { links, solids, masses, lengths } = one;
  if (!links) return new Float64Array(0);
  const { balls, faults } = links;
  const poses: Float64Array = given ??
    placeLooseLinks(one, places, states, second);
  const boxes: Float64Array = new Float64Array(
    6 * (count ?? (solids.length + masses.length + lengths.length)),
  );
  const middle: Float64Array = new Float64Array(3);
  for (let link: number = 0; 6 * link < boxes.length; ++link) {
    if (links.links[link]?.solids.length === 0) {
      boxes.fill(Infinity, 6 * link, 6 * link + 3);
      boxes.fill(-Infinity, 6 * link + 3, 6 * link + 6);
      continue;
    }
    const radius: number = faults[link] === null
      ? upperSum(balls[4 * link + 3], link < solids.length ? solids[link].clearance : 0)
      : Infinity;
    writeBallBox(poses, 7 * link, balls, 4 * link, radius, middle, boxes, 6 * link);
  }
  return boxes;
}
