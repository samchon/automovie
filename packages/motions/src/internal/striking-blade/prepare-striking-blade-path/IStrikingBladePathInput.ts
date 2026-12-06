import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStrikingBladePathInput {
  /**
   * The authored path, its normalized stopping point and its travel.
   */
  stroke: Pick<
    IAutoMovieMotionHumanStrikingBlade.IStroke,
    "path" | "stop" | "follow" | "advance"
  >;

  /**
   * Read the placed shoulder from the current posture or a prepared bone reading.
   */
  shoulderOf: (
    posture: IAutoMovieMotionHumanPosture,
    read?: () => IAutoMovieResolvedBones,
  ) => IAutoMovieVector3;

  /**
   * World positions of the holding shoulder at stroke start and landing.
   */
  borne: readonly [IAutoMovieVector3, IAutoMovieVector3];
}
