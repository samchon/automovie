import type {
  IAutoMovieMotionHumanDriveKeys,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** The moving joints of a machine and when they move. */
export interface IRideMachine {
  /** The phases after `ready`, every one at its authored seconds. */
  phases: readonly Pick<IAutoMovieMotionHumanPhases.IPhase, "name" | "length">[];

  /** The travel of each joint. */
  joints: readonly Omit<IAutoMovieMotionHumanDriveKeys, "prop">[];

  /** The instant the action is about. */
  decisive: string;
}
