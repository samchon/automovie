import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";

/**
 * Whether a track other than a limb's can write a bone's joint. The goals of a
 * posture close the limbs and digits that the posture states.
 */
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
    case "goals":
      return true;
    case "compression":
    case "limb":
    case "prop":
    case "root":
    default:
      return false;
  }
}
