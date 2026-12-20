import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function preparePhysicalIcpPlannerToolsDetach(
  frame: PhysicalPlanarPolygon.IFrame,
): (
  attached: PhysicalIcpPlannerTools.IAttached,
) => PhysicalIcpPlannerTools.IState {
  const f: PhysicalIcpPlannerTools.IFloor = frame.forward;
  const world: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    frame,
  );
  return (
    attached: PhysicalIcpPlannerTools.IAttached,
  ): PhysicalIcpPlannerTools.IState => ({
    position: world(attached.position),
    velocity: {
      x: attached.velocity.x * f.x + attached.velocity.y * f.z,
      z: attached.velocity.x * f.z - attached.velocity.y * f.x,
    },
  });
}
