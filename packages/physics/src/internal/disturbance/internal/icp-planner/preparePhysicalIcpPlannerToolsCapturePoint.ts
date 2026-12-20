import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_TOOLS_EPSILON } from "./PHYSICAL_ICP_PLANNER_TOOLS_EPSILON";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function preparePhysicalIcpPlannerToolsCapturePoint(
  omega: number,
  initial: PhysicalIcpPlannerTools.IFloor,
  pivot: PhysicalIcpPlannerTools.IFloor,
): (t: number) => PhysicalIcpPlannerTools.IState {
  const dx: number = initial.x - pivot.x;
  const dz: number = initial.z - pivot.z;
  if (Math.hypot(dx, dz) <= PHYSICAL_ICP_PLANNER_TOOLS_EPSILON)
    return (): PhysicalIcpPlannerTools.IState => ({
      position: { ...initial },
      velocity: { x: 0, z: 0 },
    });
  return (t: number): PhysicalIcpPlannerTools.IState => {
    const growth: number = Math.exp(omega * t);
    const rate: number = omega * growth;
    return {
      position: interpolatePhysicalIcpPlannerTools(pivot, initial, growth),
      velocity: { x: dx * rate, z: dz * rate },
    };
  };
}
