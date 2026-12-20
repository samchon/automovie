import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerCmps } from "../../physics/solver/PhysicalIcpPlannerCmps";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { centroidPhysicalIcpPlannerCmps } from "./centroidPhysicalIcpPlannerCmps";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerCmpsBetween(
  first: PhysicalIcpPlannerCmps.IFoot,
  parameters: PhysicalIcpPlannerCmps.IParameters,
): (
  second: PhysicalIcpPlannerCmps.IFoot,
) => PhysicalIcpPlannerTools.IFloor {
  const a: PhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(
    first,
  );
  const local: (
    point: PhysicalPlanarPolygon.ILocalPoint,
  ) => PhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(first.frame);
  const world: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(first.frame);
  const chicken: number = Math.min(Math.max(parameters.chicken, 0.0), 1.0);
  const early: boolean = chicken <= 0.5;
  const toMiddle: number = chicken * 2.0;
  const toSecond: number = (chicken - 0.5) * 2.0;
  return (
    second: PhysicalIcpPlannerCmps.IFoot,
  ): PhysicalIcpPlannerTools.IFloor => {
    const b: PhysicalIcpPlannerTools.IFloor = centroidPhysicalIcpPlannerCmps(
      second,
    );
    const fromSecond: (
      point: PhysicalPlanarPolygon.IPoint,
    ) => PhysicalIcpPlannerTools.IFloor =
      preparePlanarPolygonWorld(second.frame);

    // The joint hull in the first sole's frame, a rigid copy of the
    // reference's world hull.
    const joint: PhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
      ...first.polygon,
      ...second.polygon.map(
        (
          p: PhysicalPlanarPolygon.IPoint,
        ): PhysicalPlanarPolygon.IPoint =>
          local(fromSecond(p)),
      ),
    ]);
    const middle: PhysicalIcpPlannerTools.IFloor = world(
      planarPolygonCentroid(joint),
    );
    return early
      ? interpolatePhysicalIcpPlannerTools(a, middle, toMiddle)
      : interpolatePhysicalIcpPlannerTools(middle, b, toSecond);
  };
}
