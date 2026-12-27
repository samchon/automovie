import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import { placePoint } from "./placePoint";
import { readLever } from "./readLever";

/**
 * Whether the turn of a link leaves the shape of a part where it is, because the own axes
 * of all its solids lie on the line about which the link turns.
 *
 * The part has to be fixed to the link. Then one pose tells it for all of them, and for the link of
 * the part itself {@link IClearancePart.spins} has the answer.
 */
export function turnsInItself(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  link: number,
  { link: outer, axes, ball }: Pick<IClearancePart, "link" | "axes" | "ball">,
  places: Float64Array,
  scratch: Float64Array,
): boolean {
  if (axes === null) return false;
  for (let at: number = 0; at < axes.length; at += 3) {
    placePoint(places, 7 * outer, axes, at, scratch);
    if (
      readLever(links[link]!, link, places, scratch[0]!, scratch[1]!, scratch[2]!, scratch) >
      ON_LINE * ball[3]!
    )
      return false;
  }
  return true;
}

/** Share of the radius of a part within which its axis lies on a line: rounding with six digits to spare. */
const ON_LINE: number = 1e-9;
