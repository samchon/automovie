import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export function scaledPhysicalDisturbanceForm(
  p: PhysicalIcpPlannerTools.IFloor,
  k: number,
): PhysicalIcpPlannerTools.IFloor {
  return { x: p.x * k, z: p.z * k };
}
