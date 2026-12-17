import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";

/** Whether a track other than a limb's writes a bone's joint. */
export function writesHumanBone(
  track: IAutoMovieMotionHumanPreparedTrack,
  bone: AutoMovieHumanoidBone,
): boolean {
  switch (track.type) {
    case "joint":
    case "level":
      return track.bone === bone;
    case "aim":
      return track.chain.some(
        (link: IAutoMovieMotionHumanPreparedAim.ILink): boolean =>
          link.bone === bone,
      );
    case "posture":
      return track.channels.includes(motionHumanChannel(bone));
    default:
      return false;
  }
}
