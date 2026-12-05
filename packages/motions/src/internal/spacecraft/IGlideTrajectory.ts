import type { IGlideSample } from "./IGlideSample";

/** A cabin transfer's travel for its placed rails, shared by reach admission and sampling. */
export interface IGlideTrajectory {
  /** Distance covered over each push or brake ramp, metres. */
  rampDistance: number;

  /** Read the travel at an action second. */
  sample(t: number): IGlideSample;
}
