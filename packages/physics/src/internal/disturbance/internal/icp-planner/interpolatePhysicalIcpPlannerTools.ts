import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export function interpolatePhysicalIcpPlannerTools(
  a: PhysicalIcpPlannerTools.IFloor,
  b: PhysicalIcpPlannerTools.IFloor,
  alpha: number,
): PhysicalIcpPlannerTools.IFloor {
  return {
    x: (1.0 - alpha) * a.x + alpha * b.x,
    z: (1.0 - alpha) * a.z + alpha * b.z,
  };
}
