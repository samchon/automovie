import type { IAutoMovieMotionHumanSeatedReach } from "@automovie/interface";

/**
 * A seated trunk's forward lean, as a share of its joints' rooms.
 */
export interface IHandshakeMeetingLean {
  /** The share of the joints' rooms taken. */
  share: number;

  /** The seated joints the lean uses (`HumanSeatedReach.need`). */
  joints: IAutoMovieMotionHumanSeatedReach.IJoint[];
}
