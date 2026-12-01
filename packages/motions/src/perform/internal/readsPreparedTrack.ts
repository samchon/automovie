import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * Whether a read needs a track: its window holds the second and it writes a
 * channel read, or a bone another channel read hangs from. The root carries
 * every channel and the trunk every channel but the root. A prop's track writes
 * no channel of the body.
 */
export function readsPreparedTrack(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  track: IAutoMovieMotionHumanPreparedTrack,
): boolean {
  if (props.seconds < track.from || track.to < props.seconds) return false;
  if (track.type === "prop") return false;
  if (
    props.channels === undefined ||
    track.type === "root" ||
    track.type === "posture" ||
    track.type === "goals"
  )
    return true;
  const written: AutoMovieMotionHumanChannel =
    track.type === "limb"
      ? track.limb
      : track.type === "compression"
        ? "trunk"
        : motionHumanChannel(
            track.type === "aim"
              ? track.bones[track.bones.length - 1]!
              : track.bone,
          );
  if (written !== "trunk") return props.channels.includes(written);
  for (const channel of props.channels) if (channel !== "root") return true;
  return false;
}
