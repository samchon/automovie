import type { PhysicalIcpPlannerCmps } from "../../physics/solver/PhysicalIcpPlannerCmps";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function centroidPhysicalIcpPlannerCmps(
  foot: PhysicalIcpPlannerCmps.IFoot,
): PhysicalIcpPlannerTools.IFloor {
  return preparePlanarPolygonWorld(foot.frame)(
    planarPolygonCentroid(planarPolygonHull(foot.polygon)),
  );
}
