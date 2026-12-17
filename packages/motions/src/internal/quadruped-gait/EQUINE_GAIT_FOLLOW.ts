import type { IAutoMovieGaitTable } from "@automovie/interface";

/**
 * The share of a hoof's fore-and-aft travel that its top joint follows.
 *
 * Fore: the shoulder joint's travel under a scapula of 0.311 of the withers
 * height (Matsuura et al. 2008) turning through 19.4 degrees. Hind: the hip
 * joint's under the pelvis's 8.2 degrees (Back et al. 1996). Each is taken over
 * the 1.1 m a hoof travels in stance, so both are derived, not measured.
 */
export const EQUINE_GAIT_FOLLOW: Readonly<IAutoMovieGaitTable.IPair> = {
  fore: 0.16,
  hind: 0.05,
};
