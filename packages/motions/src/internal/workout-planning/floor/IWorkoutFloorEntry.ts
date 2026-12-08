import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A floor entry.
 */
export interface IWorkoutFloorEntry {
  /**
   * Whether the exercise keeps the held floor stance it is entered in.
   */
  held: boolean;

  /**
   * The displayed posture a lowered or held entry starts from; null from
   * standing.
   */
  entered: IAutoMovieMotionHumanPosture | null;
}
