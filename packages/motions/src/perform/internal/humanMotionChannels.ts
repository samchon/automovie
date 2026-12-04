import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * The channels a prepared motion's tracks drive, each once, in track order.
 */
export function humanMotionChannels(
  motion: Pick<IAutoMovieMotionHumanPreparedPart, "tracks">,
): AutoMovieMotionHumanChannel[] {
  const channels: readonly AutoMovieMotionHumanChannel[] =
    motion.tracks.flatMap(driven);
  return channels.filter(
    (channel: AutoMovieMotionHumanChannel, i: number): boolean =>
      channels.indexOf(channel) === i,
  );
}

/*
 * The channels one track drives.
 */
function driven(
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
      return track.driven === false ? [] : [motionHumanChannel(track.bone)];
    case "level":
      return [motionHumanChannel(track.bone)];
    case "aim":
      return track.chain.map(
        ({
          bone,
        }: IAutoMovieMotionHumanPreparedAim.ILink): AutoMovieMotionHumanChannel =>
          motionHumanChannel(bone),
      );
  }
}
