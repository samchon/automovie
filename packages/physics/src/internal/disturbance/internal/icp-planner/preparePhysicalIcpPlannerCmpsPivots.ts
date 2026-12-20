import { AutoMovieGeometryPlanarArea } from "@automovie/geometry";
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerCmps } from "../../physics/solver/PhysicalIcpPlannerCmps";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
const { measure: measurePlanarArea } = AutoMovieGeometryPlanarArea;
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { insidePhysicalIcpPlannerCmps } from "./insidePhysicalIcpPlannerCmps";
import { preparePhysicalIcpPlannerCmpsConstrain } from "./preparePhysicalIcpPlannerCmpsConstrain";

export function preparePhysicalIcpPlannerCmpsPivots(foot: PhysicalIcpPlannerCmps.IFoot, parameters: PhysicalIcpPlannerCmps.IParameters): {
  entry(): PhysicalIcpPlannerTools.IFloor;
  exit(): PhysicalIcpPlannerCmps.IPreparedStep["exit"];
} {
  const hull: PhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
    foot.polygon,
  );
  const world: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  const constrain = preparePhysicalIcpPlannerCmpsConstrain(hull, parameters);
  function entry(): PhysicalIcpPlannerTools.IFloor {
    return world(
      constrain(
        { x: 0, y: 0 },
        insidePhysicalIcpPlannerCmps(foot.side, parameters.entryOffset),
        parameters.entryBounds,
      ),
    );
  }
  function exit(): PhysicalIcpPlannerCmps.IPreparedStep["exit"] {
    if (measurePlanarArea(hull) === 0.0) {
      const vertex = world(hull[0]!);
      return () => ({ ...vertex });
    }
    const local = preparePlanarPolygonLocal(foot.frame);
    const offset = insidePhysicalIcpPlannerCmps(
      foot.side,
      parameters.exitOffset,
    );
    const bounds = parameters.exitBounds;
    return (upcoming) => world(constrain(local(upcoming), offset, bounds));
  }
  return { entry, exit };
}
