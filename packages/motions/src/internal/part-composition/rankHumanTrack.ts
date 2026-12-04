import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/** Lay the root and base posture first, then the trunk and head, then the limbs. */
export function rankHumanTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
): 0 | 1 | 2 {
  if (track.type === "root") return 0;
  if (track.type === "joint" && track.entered === true) return 0;
  if (track.type === "posture") return track.over ? 1 : 0;
  if (track.type === "goals") return 2;
  if (track.type === "compression") return 1;
  if (track.type === "limb" || track.type === "prop") return 2;
  const channel: AutoMovieMotionHumanChannel = motionHumanChannel(
    track.type === "aim"
      ? track.chain[track.chain.length - 1]!.bone
      : track.bone,
  );
  return channel === "trunk" || channel === "head" ? 1 : 2;
}
