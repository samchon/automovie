import type { IPrepareHumanKnotTrajectoryFixed } from "./IPrepareHumanKnotTrajectoryFixed";
import type { IPrepareHumanKnotTrajectoryOptimal } from "./IPrepareHumanKnotTrajectoryOptimal";

/**
 * How a curve's pieces are timed.
 */
export type IPrepareHumanKnotTrajectoryTiming = IPrepareHumanKnotTrajectoryFixed | IPrepareHumanKnotTrajectoryOptimal;
