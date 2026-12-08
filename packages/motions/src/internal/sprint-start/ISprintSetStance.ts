import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A set stance at one total tilt: pelvis pitch, spine flexion, and hips and
 * root placed so the shoulders stand over the hands, world metres.
 */
export interface ISprintSetStance {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
  hips: IAutoMovieVector3;
  /**
   * The hip joints' midpoint.
   */
  pelvis: IAutoMovieVector3;
  root: IAutoMovieVector3;
}
