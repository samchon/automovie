import type { IGlideTrajectory } from "./IGlideTrajectory";

/** A cabin transfer's phase boundaries before its rails are placed. */
export interface IGlideClock {
  /** When the arrival handrail is caught, seconds. */
  catchAt: number;

  /** The transfer's end, seconds since its start. */
  end: number;

  /** Prepare the travel for the placed rails' separation in metres. */
  prepare(distance: number): IGlideTrajectory;
}
