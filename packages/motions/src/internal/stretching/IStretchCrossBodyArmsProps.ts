import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The inputs of the cross-body stretch's two arms.
 */
export interface IStretchCrossBodyArmsProps {
  /** The body. */
  body: IAutoMovieMotionHumanBody;

  /** The stretched arm's side. */
  side: AutoMovieHumanSide;

  /** The stretch's length, seconds. */
  duration: number;

  /** Each arm's resting angles. */
  rest: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanArmAngles.IAngles;

  /** The arms' weight over time. */
  weight: (t: number) => number;

  /** The entry's unit heading, world. */
  forward: IAutoMovieVector3;

  /** The entry's heading, degrees. */
  yaw: number;
}
