import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";

export function preparePhysicalIcpPlannerToolsAttach(
  frame: PhysicalPlanarPolygon.IFrame,
): (
  state: PhysicalIcpPlannerTools.IState,
) => PhysicalIcpPlannerTools.IAttached {
  const f: PhysicalIcpPlannerTools.IFloor = frame.forward;
  const local: (
    point: PhysicalPlanarPolygon.ILocalPoint,
  ) => PhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(frame);
  return (
    state: PhysicalIcpPlannerTools.IState,
  ): PhysicalIcpPlannerTools.IAttached => ({
    position: local(state.position),
    velocity: {
      x: state.velocity.x * f.x + state.velocity.z * f.z,
      y: state.velocity.x * f.z - state.velocity.z * f.x,
    },
  });
}
