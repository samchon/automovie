import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/**
 * The coordinate that a coupling always gives from others: the one whose load it bears, else a loose one of a sum with
 * the greatest factor.
 *
 * @returns `null` for one that gives none: a sum with a range, one that reads its coordinates through tables alone, and
 *   a tie that binds for a while or one way.
 */
export function chooseFollower(
  coupling: AutoMovieGeometryRigRoomOperations.RigCoupling,
  isLoose: (coordinate: number) => boolean,
): number | null {
  const able: readonly number[] = AutoMovieGeometryRigRoomOperations.followersOf(coupling);
  if (able.length === 0) return null;
  if (coupling.type !== "sum") return able[0];
  if (coupling.holds !== undefined && able.includes(coupling.holds))
    return coupling.holds;
  const { coordinates, factors } = coupling;
  function sizeOf(coordinate: number): number {
    return Math.abs(factors[coordinates.indexOf(coordinate)]);
  }
  return able.filter(isLoose).reduce<number | null>(
    (best, one) => (best === null || sizeOf(one) > sizeOf(best) ? one : best),
    null,
  );
}
