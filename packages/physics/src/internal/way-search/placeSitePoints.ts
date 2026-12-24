import { placePoint } from "../clearance/placePoint";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySite } from "./IWaySite";

/** Give the point of A and then that of B in the world, at the pose that was placed last. */
export function placeSitePoints(
  { places, pairs }: IWaySearch,
  { index, points }: IWaySite,
): Float64Array {
  const { a, b } = pairs[index]!.pair;
  const placed: Float64Array = new Float64Array(6);
  placePoint(places, 7 * a.link, points, 0, placed.subarray(0, 3));
  placePoint(places, 7 * b.link, points, 3, placed.subarray(3, 6));
  return placed;
}
