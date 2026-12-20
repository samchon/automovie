import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function mergePhysicalDisturbanceResponse(
  stance: readonly PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  hull: readonly PhysicalPlanarPolygon.IPoint[],
): PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot {
  if (stance.length === 1) return stance[0]!;
  const origin: PhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(
    planarPolygonCentroid(hull),
  );
  const frame: PhysicalPlanarPolygon.IFrame = {
    origin,
    forward: swing.frame.forward,
  };
  const local: (
    point: PhysicalPlanarPolygon.ILocalPoint,
  ) => PhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  const lateral: number = local(swing.frame.origin).y;
  return {
    bone: stance
      .map(
        (
          foot: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
        ): string => foot.bone,
      )
      .join("+"),
    side: lateral > 0 ? "right" : "left",
    frame,
    polygon: planarPolygonHull(
      hull.map(
        (
          p: PhysicalPlanarPolygon.IPoint,
        ): PhysicalPlanarPolygon.IPoint =>
          local(toPhysicalSupportSpanContactsWorld(p)),
      ),
    ),
  };
}
