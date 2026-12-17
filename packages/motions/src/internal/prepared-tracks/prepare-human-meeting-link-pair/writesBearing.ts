import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";

/** Identify underlying parts that would supersede the admitted gait. */
export function writesBearing(
  track: IAutoMovieMotionHumanPreparedTrack,
): boolean {
  function bearing(channel: AutoMovieMotionHumanChannel): boolean {
    return channel === "root" ||
      channel === "trunk" ||
      channel === "leftLeg" ||
      channel === "rightLeg";
  }
  if (track.type === "root") return true;
  if (track.type === "limb")
    return track.limb === "leftLeg" ||
    track.limb === "rightLeg";
  if (track.type === "posture") return track.channels.some(bearing);
  if (track.type === "joint" || track.type === "level")
    return bearing(motionHumanChannel(track.bone));
  return track.type === "aim" &&
    track.chain.some(({ bone }): boolean => bearing(motionHumanChannel(bone)));
}
