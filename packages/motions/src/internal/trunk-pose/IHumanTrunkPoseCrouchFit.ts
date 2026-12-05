import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * A crouch fitted on its standing posture, for `humanTrunkPoseCrouched`.
 */
export interface IHumanTrunkPoseCrouchFit {
  /** The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /** Where the standing posture's feet are planted. */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /** The legs kept planted. */
  legs: readonly AutoMovieHumanSide[];

  /** How far the hips sink at the full share, metres. */
  depth: number;

  /** The trunk's forward inclination at the full share, degrees. */
  pitch: number;

  /** How far the hips move back at the full share, metres. */
  displacement: number;

  /** The balance correction along the heading at the full share, metres. */
  back: number;
}
