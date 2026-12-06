import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";

/**
 * A piece of the trajectory, a hold or the move into one: its end and its
 * read.
 */
export interface IPiece {
  end: number;
  read: HumanReachTrajectoryRead;
}
