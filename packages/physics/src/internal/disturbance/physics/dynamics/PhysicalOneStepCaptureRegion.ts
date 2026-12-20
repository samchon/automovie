import type { PhysicalPlanarPolygon } from "../collision/PhysicalPlanarPolygon";

/** Types used by the disturbance solver. */
export namespace PhysicalOneStepCaptureRegion {

  /** The capture point and pendulum rate shared by every trial duration. */
  export type ICapture = Pick<IInput, "capture" | "omega">;


  /** The swing timing and capture point a region is read from. */
  export interface IInput {
    /** The swing time left, seconds. */
    remaining: number;

    /** The capture point, metres. */
    capture: PhysicalPlanarPolygon.IPoint;

    /** The pendulum's natural rate, per second. */
    omega: number;
  }
}
