import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function outlinePhysicalDisturbanceForm(
  foot: PhysicalDisturbanceForm.Foot,
): PhysicalIcpPlannerTools.IFloor[] {
  const world: (
    p: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  return foot.polygon.map(
    (
      p: PhysicalPlanarPolygon.IPoint,
    ): PhysicalIcpPlannerTools.IFloor =>
      world(p),
  );
}
