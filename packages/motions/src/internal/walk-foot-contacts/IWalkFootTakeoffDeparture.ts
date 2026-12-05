import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The departure a swing reads.
 */

/**
 * The actual lowest authored sole socket and its starting position.
 */
export interface IWalkFootTakeoffDeparture {
  /**
   * The socket.
   */
  socket: IAutoMovieMotionHumanFoot.Socket;

  /**
   * Its world point at release, metres.
   */
  point: IAutoMovieVector3;
}
