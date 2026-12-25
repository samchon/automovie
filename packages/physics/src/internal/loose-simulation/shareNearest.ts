import { nearestShares } from "./nearestShares";

/**
 * Find where two straight pieces are nearest to each other, as the shares of both at which the two
 * places lie, as {@link nearestShares} does for points of a list.
 *
 * @param a Begin of the first piece.
 * @param b Its end.
 * @param c Begin of the second piece.
 * @param d Its end.
 */
export function shareNearest(
  a: IPlace,
  b: IPlace,
  c: IPlace,
  d: IPlace,
): readonly [number, number] {
  const shares: Float64Array = new Float64Array(2);
  nearestShares(Float64Array.of(...a, ...b, ...c, ...d), 0, 1, 2, 3, shares);
  return [shares[0], shares[1]];
}

/** A place in the world, metres. */
type IPlace = readonly [number, number, number];
