import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * The posture reader that selects the handshake transport by time.
 */
export type IHandshakePlaybackResult = {
  posture: IAutoMovieMotionHumanActionPlan["posture"];
};
