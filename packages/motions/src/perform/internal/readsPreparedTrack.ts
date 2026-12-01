import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * Whether a read needs a track: its window holds the second and it writes a
 * channel read, or a bone another channel read hangs from. The root carries
 * every channel and the trunk every channel but the root. A prop's track writes
 * no channel of the body.
 *
 * A window's last second is the next one's where a track of the same target
 * starts there, and the window's own where none does.
 */
export function prepareReadsPreparedTrack(
  motion: Pick<IAutoMovieMotionHumanPrepared, "tracks">,
  track: IAutoMovieMotionHumanPreparedTrack,
): (
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
) => boolean {
  if (track.type === "prop") return (): boolean => false;
  const start: number = track.from;
  const end: number = track.to;
  const met: boolean = motion.tracks.some(
    (other: IAutoMovieMotionHumanPreparedTrack): boolean =>
      other !== track &&
      other.from === end &&
      other.type === track.type &&
      targeted(other) === targeted(track),
  );
  if (track.type === "root" || track.type === "posture")
    return (t: number): boolean =>
      start <= t && (t < end || (t === end && !met));
  // A limb's goal closes only for a read of some limb.
  if (track.type === "goals")
    return (
      t: number,
      channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    ): boolean =>
      start <= t &&
      (t < end || (t === end && !met)) &&
      (channels === undefined ||
        channels.some(
          (channel: AutoMovieMotionHumanChannel): boolean =>
            channel !== "root" && channel !== "trunk" && channel !== "head",
        ));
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
  return (
    t: number,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  ): boolean =>
    start <= t &&
    (t < end || (t === end && !met)) &&
    (channels === undefined ||
      channels.some((channel: AutoMovieMotionHumanChannel): boolean =>
        written === "trunk" ? channel !== "root" : channel === written,
      ));
}

/*
 * What a track writes: its bone, its limb, its posture or its prop.
 */
function targeted(
  track: IAutoMovieMotionHumanPreparedTrack,
): string | undefined {
  switch (track.type) {
    case "root":
      return undefined;
    case "posture":
      return track.name;
    case "goals":
      return track.of;
    case "limb":
      return track.limb;
    case "aim":
      return track.bones[track.bones.length - 1];
    case "joint":
    case "level":
    case "compression":
      return track.bone;
    case "prop":
      return undefined;
  }
}
