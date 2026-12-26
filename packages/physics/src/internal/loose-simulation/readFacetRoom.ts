import { facetLowerBound } from "../clearance/facetLowerBound";
import type { ILooseRoom } from "./ILooseRoom";

/**
 * Tell how far a triangle is from a solid at least, without reading the distance.
 *
 * Every place of a triangle lies between its corners, so none has gone farther since than the corner that went
 * farthest in the axes of the solid. No distance changes by more than that.
 *
 * @param slot Number of the triangle times the count of all solids plus that of the solid.
 * @param lies Where the corners are now in the axes of the solid, nine numbers.
 * @returns Metres, or negative infinity where nothing was read.
 */
export function readFacetRoom(
  { facets }: Pick<ILooseRoom, "facets">,
  slot: number,
  lies: Float64Array,
): number {
  const known: Float64Array | undefined = facets.get(slot);
  return known ? facetLowerBound(known, lies) : -Infinity;
}
