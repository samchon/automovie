import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
} from "@automovie/interface";

/** A bone some requested chain passes through. */
export interface IPlacedBoneOwn {
  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** Its rest under its parent. */
  rest: IAutoMovieBone["rest"];
}
