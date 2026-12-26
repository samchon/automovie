import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import { placeLooseLinks } from "./placeLooseLinks";
import { readGaps } from "./readGaps";

/**
 * Read how far points and pieces of cords are from solids.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param near Metres beyond which a lower bound of the distance is enough.
 */
export function readPairs(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  near?: number,
  poses?: Float64Array,
): readonly AutoMoviePhysicsClearanceReading.IReading[] {
  const { links, solids } = one;
  if (!links || pairs.length === 0) return [];
  return readGaps(one, {
    bodies: links,
    places: poses ?? placeLooseLinks(one, places, states, second),
    ...(near === undefined ? {} : { near }),
    pairs: pairs.map(({ item, solid }) => ({
      type: "apart",
      a: solid,
      b: solids.length + item,
      gap: 0,
    })),
  });
}
