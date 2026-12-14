import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

/** A track that may hold the limb. */
export interface IHold {
  track:
    | IAutoMovieMotionHumanPreparedLimb
    | IAutoMovieMotionHumanPreparedPosture;

  /** Whether it holds the limb at a second, including window admission. */
  held: (t: number) => boolean;
}
