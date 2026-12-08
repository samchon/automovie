import { AutoMovieEnginePhysics } from "@automovie/engine";

import { MOUNT_FRAME_ROUNDOFF } from "./MOUNT_FRAME_ROUNDOFF";

/**
 * The roundoff shared by sagittal admission and a single support witness.
 */
export function seatPrecision(
  support: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>>,
  rise: number,
): number {
  return (
    MOUNT_FRAME_ROUNDOFF *
    Math.max(
      1,
      Math.abs(support.min.z),
      Math.abs(support.max.z),
      Math.abs(support.max.y),
      Math.abs(rise),
    )
  );
}
