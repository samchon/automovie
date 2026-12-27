import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";

/** The two ends of a surface on its way. */
export function readGapWay({
  from,
  to,
}: AutoMoviePhysicsSurfaceGap.IWay): readonly [ICrossingSlot, ICrossingSlot] {
  return [(from as ICrossingSurface).slot, (to as ICrossingSurface).slot];
}
