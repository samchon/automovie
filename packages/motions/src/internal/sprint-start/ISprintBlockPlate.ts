import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One plate face in world space.
 */
export interface ISprintBlockPlate {
  /**
   * The middle of the face's lower edge, where the ball of the foot rests with
   * the toes on the track, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The heading of the face normal's horizontal part, degrees about +Y.
   */
  yaw: number;

  /**
   * The sole's pitch that lays it on the face, degrees, positive toes up: a
   * face leaning back gives a negative pitch, the heel higher than the toes.
   */
  pitch: number;
}
