import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";

/**
 * A form of the reference and its readers.
 *
 * `crossing` is undefined for a support that never holds the pivot.
 */
export interface IPhysicalDisturbanceFollowForm {
  form: PhysicalDisturbanceForm.IForm;
  value: (t: number) => PhysicalIcpPlannerTools.IState;
  shift: (start: number) => PhysicalDisturbanceForm.IForm;
  crossing: ReturnType<IPhysicalDisturbanceFollowHold["crossing"]> | undefined;
}
