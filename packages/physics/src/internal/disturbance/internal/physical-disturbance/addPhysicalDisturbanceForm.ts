import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export function addPhysicalDisturbanceForm(
  a: PhysicalIcpPlannerTools.IFloor,
  b: PhysicalIcpPlannerTools.IFloor,
  k: number = 1,
): PhysicalIcpPlannerTools.IFloor {
  return { x: a.x + k * b.x, z: a.z + k * b.z };
}
