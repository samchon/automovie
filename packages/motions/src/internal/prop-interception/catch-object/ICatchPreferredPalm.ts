import type { IHumanPalmOnSpherePlace } from "../IHumanPalmOnSpherePlace";

/**
 * The preferred palm point and the remaining turn within its optical cap.
 *
 * Recentring leaves only the portion of the swing band whose full cone lies
 * inside the original bounds. Turning about the palm normal remains free.
 */
export interface ICatchPreferredPalm extends IHumanPalmOnSpherePlace {
  band?: number;
  incomingBand?: number;
}
