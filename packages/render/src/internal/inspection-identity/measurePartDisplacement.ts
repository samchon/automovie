import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { IRigidSurfaceSnapshot } from "../collision-inspection/IRigidSurfaceSnapshot";
import { measureAffineDisplacement } from "../collision-inspection/measureAffineDisplacement";
import { measureCollisionDisplacement } from "../collision-inspection/measureCollisionDisplacement";
import type { ILayerState } from "./ILayerState";

/**
 * How far a point of a part moves between two placed instants, in metres.
 *
 * A part whose geometry is only a world box is also measured by the transforms
 * of its rigid surface, for a wheel that turns in place leaves its box as it is.
 * Null when an instant has no pose of the part.
 */
export function measurePartDisplacement(
  first: ILayerState,
  last: ILayerState,
  id: string,
): number | null {
  const begin: ICollisionMotionPose | undefined = first.motion.get(id);
  const end: ICollisionMotionPose | undefined = last.motion.get(id);
  if (begin === undefined || end === undefined) return null;
  // A persistent part is immutable across the instants that retain it.
  const part: IAutoMovieSceneCollision.IPart | undefined = last.parts.get(id);
  if (begin === end || (part !== undefined &&
    part === first.parts.get(id)))
    return 0;
  const moved: number = measureCollisionDisplacement(begin, end);
  const from: IRigidSurfaceSnapshot | undefined = first.collected.surfaces.get(
    id,
  )?.rigidSnapshot;
  const to: IRigidSurfaceSnapshot | undefined = last.collected.surfaces.get(
    id,
  )?.rigidSnapshot;
  if (
    part?.geometry?.kind !== "envelope" ||
    from === undefined ||
    to === undefined ||
    to.topology.bounds.isEmpty()
  )
    return moved;
  return Math.max(
    moved,
    measureAffineDisplacement(
      to.topology.bounds,
      from.world.elements,
      to.world.elements,
    ),
  );
}
