import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

/*
 * A posture track laid on the posture read, whose limb goals are still open.
 */
export interface IPreparedPostureLaid {
  /* The track. */
  track: IAutoMovieMotionHumanPreparedPosture;

  /* What it read at the second. */
  read: IAutoMovieMotionHumanPreparedPosture.IRead;

  /* Its assembly: every joint clamped and the goals turned with the body. */
  assembled: IAutoMovieMotionHumanPosture.IAssembled;

  /* Its weight. */
  share: number;

  /* The root as it left it. */
  root: IAutoMovieMotionHumanPosture["root"];

  /* The pelvis's angles as it left them. */
  hips: IAutoMovieMotionHumanPosture["joints"]["hips"];
}
