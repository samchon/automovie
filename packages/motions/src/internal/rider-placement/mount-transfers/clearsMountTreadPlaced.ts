import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IMountTreadCell } from "./IMountTreadCell";
import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";

/**
 * Exact placed pairs, with native GJK separating the easy ones first.
 */
export function clearsMountTreadPlaced(
  actors: readonly IMountTreadCell[],
  plate: IPrepareMountTreadPlate,
  iron: readonly IPrepareMountSeatSolid[],
  precision: number,
): boolean {
  const gjk = AutoMovieEnginePhysics.preparePhysicalShapeGjk(precision);
  const plateSlop: number = Math.max(precision, 1e-5);
  for (const obstacle of [plate, ...iron]) {
    const tolerance: number = obstacle === plate ? plateSlop : precision;
    const other: IAutoMoviePhysicalShapeBounds.IResult =
      obstacle === plate
        ? plate.bounds
        : AutoMovieEnginePhysics.preparePhysicalShapeBounds(obstacle.shape)(
            obstacle.pose,
          );
    const near: IMountTreadCell[] = actors.filter(
      ({ bounds }: IMountTreadCell): boolean =>
        bounds.max.x > other.min.x &&
        bounds.min.x < other.max.x &&
        bounds.max.y > other.min.y &&
        bounds.min.y < other.max.y - (obstacle === plate ? plateSlop : 0) &&
        bounds.max.z > other.min.z &&
        bounds.min.z < other.max.z,
    );
    if (near.length === 0) continue;
    const host: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(obstacle.shape)(
        obstacle.pose,
      );
    for (const actor of near) {
      const gap: AutoMovieEnginePhysicsGjkTypes.IBound = gjk(actor.solid, host);
      if (gap.lower >= 0) continue;
      if (
        gap.upper < -tolerance ||
        AutoMovieEnginePhysics.preparePhysicalShapePairDistance(actor.shape, obstacle.shape)(actor.pose, obstacle.pose) < -tolerance
      )
        return false;
    }
  }
  return true;
}
