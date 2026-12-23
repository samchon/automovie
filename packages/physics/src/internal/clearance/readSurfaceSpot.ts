import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { insideSurface } from "./insideSurface";
import { nearestSurfacePoint } from "./nearestSurfacePoint";

/**
 * Read how far a point is out of the volume of a closed surface, negative within it.
 *
 * @param point The point in the frame of the surface.
 * @param work Its `spot` receives the distance, the nearest point of the surface and
 *   the unit direction in which the point comes nearer to the volume.
 */
export function readSurfaceSpot({ tree }: IClearanceSurface, point: Float64Array, { spot, weights }: IClearanceWorkspace): number {
  const [x, y, z]: readonly [number, number, number] = [point[0]!, point[1]!, point[2]!];
  const found: Float64Array = spot.subarray(1);
  const length: number = nearestSurfacePoint(tree, x, y, z, weights, found);
  const inside: boolean = insideSurface(tree, x, y, z);
  if (length > 0) {
    const sign: number = inside ? -1 : 1;
    found[3] = (sign * (found[0]! - x)) / length;
    found[4] = (sign * (found[1]! - y)) / length;
    found[5] = (sign * (found[2]! - z)) / length;
  } else for (let axis: number = 3; axis < 6; ++axis) found[axis] = -found[axis]!;
  spot[0] = inside ? -length : length;
  return spot[0];
}
