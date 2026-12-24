import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPosedSurface } from "./IPosedSurface";
import type { IPreparedSurfaceRead } from "./IPreparedSurfaceRead";
import { poseSurface } from "./poseSurface";
import { spendCollisionWork } from "./spendCollisionWork";

/** Prepare the live vertex reader and its error only after admission. */
export function prepareLazyPosedCollisionSurface(
  budget: ICollisionSurfaceBudget,
  topology: ICollisionTopology,
  prepare: () => IPreparedSurfaceRead,
  labels: ((vertex: number) => string | undefined) | undefined,
  admitted: boolean,
  rigid: boolean = false,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  let result: CollisionSurfaceRead | undefined;
  return (): CollisionSurfaceRead => {
    if (result !== undefined) return result;
    if (
      !admitted &&
      !spendCollisionWork(budget, "posedVertices", topology.positions.count)
    )
      return (result = { success: false, type: "budget" });
    const { pose, error }: IPreparedSurfaceRead = prepare();
    const surface: IPosedSurface = poseSurface(
      topology,
      pose,
      error,
      labels,
      rigid,
    );
    return (result = { success: true, surface });
  };
}
