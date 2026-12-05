import type { IAdmission as IPrepareStepDockAdmission } from "./IAdmission";
import { refuse } from "./refuse";

/**
 * Require a bounded two-step interval between distinct props.
 */
export function admit(params: IPrepareStepDockAdmission): void {
  if (params.duration < 1.2 || params.duration > 3)
    refuse(
      "seconds",
      params.duration,
      "Boarding needs one bounded two-step interval",
      "Use a duration from 1.2 to 3 seconds",
    );
  if (
    params.docking !== undefined &&
    params.docking !== "stationary" &&
    params.docking !== "co-moving"
  )
    refuse(
      "docking",
      params.docking,
      "Unknown docking mode",
      "Use stationary or co-moving docking",
    );
  if (params.from.prop === params.to.prop)
    refuse(
      "to",
      params.to,
      "Both surfaces are on the same prop",
      "Name a distinct deck prop",
    );
}
