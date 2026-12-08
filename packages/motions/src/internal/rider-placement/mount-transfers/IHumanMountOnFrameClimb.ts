import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMountOnFrameFinal } from "./IHumanMountOnFrameFinal";

/**
 * The climb the trajectory is read over.
 */
export interface IHumanMountOnFrameClimb {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The seat.
   */
  seat: IAutoMovieMotionHumanSeated.ISeat;

  /**
   * The seat socket where the climb starts, world metres.
   */
  start: IAutoMovieVector3;

  /**
   * The seat socket on the seat, world metres.
   */
  goal: IAutoMovieVector3;

  /**
   * The climb's seconds.
   */
  climb: number;

  /**
   * How far above the seat the socket passes, metres.
   */
  hop: number;

  /**
   * The heading at the start, degrees.
   */
  yaw: number;

  /**
   * How far the pelvis turns onto the seat, degrees.
   */
  turn: number;

  /**
   * The seated pitch and joints the climb ends in.
   */
  final: IHumanMountOnFrameFinal;
}
