import { lowerSum } from "../clearance/lowerSum";
import { turnDirection } from "../clearance/turnDirection";
import type { ILooseRoom } from "./ILooseRoom";
import { upperLooseTravel } from "./upperLooseTravel";

/**
 * Tell how far a point is from a solid at least, without reading the distance.
 *
 * No distance changes by more than the way that the point has gone since in the axes of the solid.
 *
 * @param slot Number of the point times the count of all solids plus that of the solid.
 * @param poses Seven numbers for each solid.
 * @param places Three numbers for each point.
 * @param here Receives the place of the point in the axes of the solid.
 */
export function readRoom(
  { gaps, spots, points }: Pick<ILooseRoom, "gaps" | "spots" | "points">,
  slot: number,
  poses: Float64Array,
  solid: number,
  places: Float64Array,
  point: number,
  here: Float64Array,
): number {
  turnDirection(
    poses,
    7 * solid,
    -1,
    places[3 * point]! - poses[7 * solid]!,
    places[3 * point + 1]! - poses[7 * solid + 1]!,
    places[3 * point + 2]! - poses[7 * solid + 2]!,
    here,
  );
  const sparse = points?.get(slot);
  if (points && !sparse) return -Infinity;
  const old = sparse ?? spots;
  const at = sparse ? 1 : 3 * slot;
  const gap = sparse ? sparse[0]! : gaps[slot]!;
  if (gap === -Infinity) return gap;
  // Both stored and current coordinates include the two cross products of
  // an inverse unit turn. Each displacement is measured in the local frame.
  const size = Math.max(
    Math.abs(old[at]!), Math.abs(old[at + 1]!), Math.abs(old[at + 2]!),
    Math.abs(here[0]!), Math.abs(here[1]!), Math.abs(here[2]!),
  );
  const error = 256 * (Number.EPSILON * size + Number.MIN_VALUE);
  const moved = upperLooseTravel(here, 0, old, at);
  return lowerSum(lowerSum(gap, -moved), -error);
}
