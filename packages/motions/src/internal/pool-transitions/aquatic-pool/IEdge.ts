import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";

/**
 * Calibrated wall crossing and horizontal clearance for the swimmer's lane.
 */
export interface IEdge {
  /**
   * Forward distance from the entered root to the wall plane, in metres.
   */
  distance: number;
  /**
   * Which named frame owns the wall contact.
   */
  point: string;
  /**
   * The displayed face at an action second.
   */
  face(t: number): IHumanSupportStepPlantsSurface;
}
