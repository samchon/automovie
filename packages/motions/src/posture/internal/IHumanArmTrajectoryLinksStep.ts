import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";

/*
 * An arm's solids at one frame of an interval.
 */
export interface IHumanArmTrajectoryLinksStep {
  /*
   * The frame's waypoint.
   */
  at: number;

  /*
   * The arm's solids there, by part (`shapes`).
   */
  solids: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]>;
}
