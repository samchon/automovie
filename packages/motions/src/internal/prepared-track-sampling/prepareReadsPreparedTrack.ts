import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";

/**
 * Whether a read needs a track: its window holds the second, its start in and
 * its end out, and it writes a channel read, or a bone another channel read
 * hangs from. The root carries every channel and the trunk every channel but the
 * root. A prop's track writes no channel of the body.
 */
export function prepareReadsPreparedTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
  terminal?: number,
): (
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
) => boolean {
  if (track.type === "prop") return (): boolean => false;
  const { start, end }: IAutoMovieMotionHumanPreparedTrack = track;
  const contains: (t: number) => boolean =
    end === terminal && start < end
      ? (t: number): boolean => start <= t && t <= end
      : AutoMovieCoreMotionSampling.prepareContains(track);
  if (track.type === "root") return contains;
  if (track.type === "goals")
    return (
      t: number,
      channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    ): boolean =>
      contains(t) && (channels === undefined || channels.some(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          channel !== "root" && channel !== "trunk" && channel !== "head",
      ));
  if (track.type === "posture") {
    if (track.channels.includes("root")) return contains;
    const trunk: boolean = track.channels.includes("trunk");
    return (
      t: number,
      channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    ): boolean =>
      contains(t) && (channels === undefined || channels.some(
        (channel: AutoMovieMotionHumanChannel): boolean =>
          (trunk && channel !== "root") || track.channels.includes(channel),
      ));
  }
  const written: readonly AutoMovieMotionHumanChannel[] =
    track.type === "aim"
      ? track.chain.map(
          (
            { bone }: IAutoMovieMotionHumanPreparedAim.ILink,
          ): AutoMovieMotionHumanChannel =>
            motionHumanChannel(bone),
        )
      : [
          track.type === "limb"
            ? track.limb
            : track.type === "compression"
              ? "trunk"
              : motionHumanChannel(track.bone),
        ];
  const carries: boolean = written.includes("trunk");
  return (
    t: number,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  ): boolean =>
    contains(t) &&
    (channels === undefined ||
      channels.some((channel: AutoMovieMotionHumanChannel): boolean =>
        carries ? channel !== "root" : written.includes(channel),
      ));
}
