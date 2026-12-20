import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";

export function constantPhysicalDisturbanceForm(
  start: number,
  p: PhysicalIcpPlannerTools.IFloor,
): PhysicalDisturbanceForm.IForm[] {
  return [{ kind: "exp", start, q: p, r: { x: 0, z: 0 } }];
}
