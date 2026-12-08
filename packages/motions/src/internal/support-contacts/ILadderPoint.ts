import type {
  IAutoMovieMotionHumanLadder,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point the route stages on a prop.
 */
export interface ILadderPoint {
  subject: string;
  key: string;
  point: IAutoMovieVector3;

  /**
   * What a hand's grip on this point holds: a rail or a rung, and the rung's
   * material if it is one.
   */
  grip?: {
    rail: boolean;
    rung: IAutoMovieMotionHumanLadder.IRung | undefined;
  };
}
