import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
} from "@automovie/interface";

/*
 * The joints `prepareHeldJoints` holds and their window.
 */
export interface IHumanHeldJoints {
  /*
   * The first second.
   */
  from: number;

  /*
   * The last second.
   */
  to: number;

  /*
   * The angles, clinical degrees by bone.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /*
   * Their weight over the motion beneath; 1 when absent.
   */
  weight?: IAutoMovieMotionHumanPreparedCurve;
}
