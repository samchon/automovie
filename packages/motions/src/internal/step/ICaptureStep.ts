import type { ICaptureSwing } from "./ICaptureSwing";
import type { ICaptureStood } from "./ICaptureStood";

/**
 * A capture step and where both feet stand once it has landed.
 */
export interface ICaptureStep {
  swing: ICaptureSwing;
  stood: ICaptureStood;
}
