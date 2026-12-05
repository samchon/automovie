import type { IHumanWalkPlan } from "./IHumanWalkPlan";

/** The admitted footfall plan for prepared walk tracks. */
export interface IPlannedWalk {
  /**
   * Planned.
   */
  success: true;

  /**
   * The footfalls.
   */
  plan: IHumanWalkPlan;
}
