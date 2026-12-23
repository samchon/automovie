import type { AutoMovieRecoveryMapCameraFreedom } from "@automovie/interface";

/**
 * Number of unknowns of a camera: a turn has three, a position three and a
 * position at a known distance two.
 */
export const RECOVERY_MAP_CAMERA_SIZES: Readonly<Record<AutoMovieRecoveryMapCameraFreedom, number>> = {
  fixed: 0,
  direction: 5,
  free: 6,
};
