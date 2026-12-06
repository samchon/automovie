import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture-curves/IPrepareHumanKnotTrajectoryTrajectory";

/**
 * One rest-to-rest piece of a timed path: its stretch of the timing, its
 * curve, and whether its via points all lie on the surface.
 */
export interface IPiece {
  start: number;
  end: number;
  trajectory: IPrepareHumanKnotTrajectoryTrajectory;
  surface: boolean;
}
