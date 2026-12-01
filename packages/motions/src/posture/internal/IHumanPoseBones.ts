import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/*
 * A reader of one body's fixed bone demand (`preparePoseBones`): each call
 * places those bones for the current pose and returns fresh frames.
 */
export interface IHumanPoseBones {
  (
    pose: IAutoMoviePose,
    prepared?: IAutoMoviePoseResolution,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
}
