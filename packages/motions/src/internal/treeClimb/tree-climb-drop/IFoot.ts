import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's first physical floor point and its prepared landing.
 */
export interface IFoot {
  /**
   * The lowest socket of the displayed foot at touchdown.
   */
  socket: IAutoMovieMotionHumanFoot.Socket;
  /**
   * The fixed world contact point in metres.
   */
  anchor: IAutoMovieVector3;
  /**
   * The hanging foot's rotation.
   */
  rotation: IAutoMovieQuaternion;
  /**
   * The foot's rotation from the hanging to the flat foot of the end of
   * absorption, by the ratio of the absorption.
   */
  turn: (ratio: number) => IAutoMovieQuaternion;
  /**
   * The foot's socket offset, by the toes' flexion, degrees.
   */
  offset: (toes?: number) => IAutoMovieVector3;
  /**
   * The displayed knee as the leg arrives.
   */
  bend: IAutoMovieVector3;
  /**
   * The second foot's remaining translation down to its floor socket.
   */
  remaining: number;
  /**
   * Seconds after the first touchdown until this foot bears load.
   */
  after: number;
}
