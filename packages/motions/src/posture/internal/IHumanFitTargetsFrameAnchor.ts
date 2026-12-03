import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

export interface IHumanFitTargetsFrameAnchor {
  /*
   * The bone whose velocity carries the frame, when it moves.
   */
  bone: AutoMovieHumanoidBone | undefined;

  /*
   * Rotation from the world into the goal frame.
   */
  inverse: IAutoMovieQuaternion;
}
