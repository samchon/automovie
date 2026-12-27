import { turnDirection } from "../clearance/turnDirection";
import type { ILooseRoom } from "./ILooseRoom";
import { squared } from "./squared";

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
  if (points !== undefined) {
    const known: Float64Array | undefined = points.get(slot);
    if (known === undefined) return -Infinity;
    const dx: number = here[0]! - known[1]!;
    const dy: number = here[1]! - known[2]!;
    const dz: number = here[2]! - known[3]!;
    return known[0]! - Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  return gaps[slot]! - Math.sqrt(
    squared(here[0]! - spots[3 * slot]!) +
      squared(here[1]! - spots[3 * slot + 1]!) +
      squared(here[2]! - spots[3 * slot + 2]!),
  );
}
