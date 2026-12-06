import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

/** A writer of a complete posture before its goals close. */
export function isPosture(
  track: IAutoMovieMotionHumanPreparedTrack,
): track is IAutoMovieMotionHumanPreparedPosture {
  return track.type === "posture";
}
