import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPosedSurface } from "./IPosedSurface";
import type { IPreparedSurfaceRead } from "./IPreparedSurfaceRead";
import { poseSurface } from "./poseSurface";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Prepare the live vertex reader and its error only after admission.
 *
 * @param prepare Gives null for a surface whose vertices are not decided, which leaves the
 *   search over it incomplete.
 */
export function prepareLazyPosedCollisionSurface(
  budget: ICollisionSurfaceBudget,
  topology: ICollisionTopology,
  prepare: () => IPreparedSurfaceRead | null,
  labels: ((vertex: number) => string | undefined) | undefined,
  admitted: boolean,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  let result: CollisionSurfaceRead | undefined;
  return (): CollisionSurfaceRead => {
    if (result !== undefined) return result;
    if (
      !admitted &&
      !spendCollisionWork(budget, "posedVertices", topology.positions.count)
    )
      return (result = { success: false, type: "budget" });
    const prepared: IPreparedSurfaceRead | null = prepare();
    if (prepared === null) return (result = { success: false, type: "incomplete" });
    const { pose, error }: IPreparedSurfaceRead = prepared;
    const surface: IPosedSurface = poseSurface(topology, pose, error, labels);
    return (result = { success: true, surface });
  };
}
