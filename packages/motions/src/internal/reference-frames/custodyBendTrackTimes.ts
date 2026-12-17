import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

/** Bind refinement to the keys the incoming pose already declares. */
export function custodyBendTrackTimes(
  track: IAutoMovieMotionHumanPreparedTrack,
): readonly number[] {
  switch (track.type) {
    case "root":
    case "limb":
    case "prop":
      return [...track.position.times, ...track.rotation.times];
    case "joint":
      return track.angles.times;
    case "aim":
    case "compression":
    case "goals":
    case "level":
    case "posture":
      return [track.start, track.end];
  }
}
