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
  if (!known) return -Infinity;
  let most: number = 0;
  for (let at: number = 0; at < 9; at += 3) {
    const x: number = lies[at] - known[at + 1];
    const y: number = lies[at + 1] - known[at + 2];
    const z: number = lies[at + 2] - known[at + 3];
    most = Math.max(most, x * x + y * y + z * z);
  }
  return known[0] - Math.sqrt(most);
}
