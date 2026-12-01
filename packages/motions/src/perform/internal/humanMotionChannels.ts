import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * The channels a prepared motion's tracks write, each once, in track order.
 */
export function humanMotionChannels(
  motion: Pick<IAutoMovieMotionHumanPreparedPart, "tracks">,
): AutoMovieMotionHumanChannel[] {
  return [...new Set(motion.tracks.flatMap(written))];
}

/*
 * The channels one track writes, or a posture drives; none for a prop's.
 */
function written(
  track: IAutoMovieMotionHumanPreparedTrack,
): AutoMovieMotionHumanChannel[] {
  switch (track.type) {
    case "root":
      return ["root"];
    case "prop":
    case "goals":
      return [];
    case "limb":
      return [track.limb];
    case "posture":
      return [...track.driven];
    case "compression":
      return ["trunk"];
    case "joint":
    case "level":
      return [motionHumanChannel(track.bone)];
    case "aim":
      return track.bones.map(motionHumanChannel);
  }
}
