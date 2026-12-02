import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * Whether a read needs a track: its window holds the second, its start in and
 * its end out, and it writes a channel read, or a bone another channel read
 * hangs from. The root carries every channel and the trunk every channel but the
 * root. A prop's track writes no channel of the body.
 */
export function prepareReadsPreparedTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
): (
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
) => boolean {
  if (track.type === "prop") return (): boolean => false;
  const start: number = track.start;
  const end: number = track.end;
  if (
    track.type === "root" ||
    track.type === "posture" ||
    track.type === "goals"
  )
    return (t: number): boolean => start <= t && t < end;
  const written: AutoMovieMotionHumanChannel =
    track.type === "limb"
      ? track.limb
      : track.type === "compression"
        ? "trunk"
        : motionHumanChannel(
            track.type === "aim"
              ? track.chain[track.chain.length - 1]!.bone
              : track.bone,
          );
  return (
    t: number,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  ): boolean =>
    start <= t &&
    t < end &&
    (channels === undefined ||
      channels.some((channel: AutoMovieMotionHumanChannel): boolean =>
        written === "trunk" ? channel !== "root" : channel === written,
      ));
}
