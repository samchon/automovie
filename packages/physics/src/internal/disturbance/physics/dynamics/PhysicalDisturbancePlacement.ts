import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlannerTools } from "../solver/PhysicalIcpPlannerTools";
import type { PhysicalPushRecovery } from "./PhysicalPushRecovery";

/** Types used by the disturbance solver. */
export namespace PhysicalDisturbancePlacement {

  /** The result of `preparePlace`'s reader. */
  export interface IPlaceResult {
    /** The footstep: the projected one, or `from` when it is kept. */
    target: PhysicalIcpPlannerTools.IFloor;

    /** Whether the reachable region is not empty. */
    viable: boolean;

    /** Whether the footstep was projected into the region this call. */
    adjusted: boolean;

    /** The preferred swing time, seconds; not positive when there is none. */
    preferred: number;

    /** The capture region at the preferred time before minimum-swing clamping. */
    region: readonly PhysicalPlanarPolygon.IPoint[];

    /** The push recovery's state after it. */
    recovery: PhysicalPushRecovery.IState;
  }
}
