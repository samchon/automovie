import { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import { readCrossingShape } from "./readCrossingShape";

/**
 * The whole surface of a rigid part as physics takes it, kept for its other pairs.
 *
 * It is its shape under the matrix that was taken at collection, so no vertex is posed and
 * nothing is charged for it.
 *
 * @returns `null` for a part that deforms, that owns only a piece of its surface or that has none.
 */
export function placeRigidSurface(
  part: ICollisionPartSurface | undefined,
): AutoMoviePhysicsSurfaceCrossing.ISurface | null {
  if (part?.rigidSnapshot === undefined || part.owns !== undefined) return null;
  if (part.placed !== undefined) return part.placed;
  const { topology, world } = part.rigidSnapshot;
  const e: readonly number[] = world.elements;
  return (part.placed = AutoMoviePhysicsSurfaceCrossing.place({
    shape: readCrossingShape(topology),
    frame: [0, 4, 8, 12].flatMap((at: number): number[] => [e[at]!, e[at + 1]!, e[at + 2]!]),
  }));
}
