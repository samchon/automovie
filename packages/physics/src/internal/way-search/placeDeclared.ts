import type { IWaySearch } from "./IWaySearch";

/**
 * Place all links where the declared way has them at one second of the search.
 *
 * The pose was read when the search was prepared, and the same input gives the same pose.
 *
 * @param at Place of the second in the list of the search.
 */
export function placeDeclared(
  { declaredPlaces, places }: Pick<IWaySearch, "declaredPlaces" | "places">,
  at: number,
): void {
  const stride: number = places.length;
  places.set(declaredPlaces.subarray(at * stride, (at + 1) * stride));
}
