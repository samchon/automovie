import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { humanChannelClaims } from "../../action-channels/humanChannelClaims";
import { humanChannelCovers } from "../../action-channels/humanChannelCovers";
import { orderHumanTracks } from "../orderHumanTracks";
import { rankHumanTrack } from "../rankHumanTrack";
import type { IDisplay } from "./IDisplay";
import type { OverlayTrack } from "./OverlayTrack";
import { shares } from "./shares";

/**
 * An appended writer can use the carrier's already prepared evaluator if it
 * has no fit, frame or hold of its own, writes only its disjoint claim, and
 * stays after every earlier track in the evaluator's ranked order. Live frame
 * readers and later layers can depend on the entire joined posture.
 */
export function independentTracks({
  holding,
  base,
  layers,
  overlays,
}: Pick<IDisplay, "holding" | "layers"> & {
  base: Pick<IAutoMovieMotionHumanPreparedPart, "inputs" | "tracks">;
  overlays: readonly {
    part: Pick<IAutoMovieMotionHumanPreparedPart, "inputs" | "tracks">;
    overlay: Pick<IAutoMovieMotionHumanSegment.IOverlay, "channels"> & {
      motion: Pick<IAutoMovieMotionHumanPreparedPart, "contacts">;
    };
  }[];
}): readonly (readonly OverlayTrack[])[] | undefined {
  if (
    overlays.length === 0 ||
    base.inputs.length !== 0 ||
    layers.length !== 0 ||
    holding
  )
    return undefined;
  let rank: number = base.tracks.reduce(
    (last: number, track: IAutoMovieMotionHumanPreparedTrack): number =>
      Math.max(last, rankHumanTrack(track)),
    0,
  );
  const independent: OverlayTrack[][] = [];
  const earlier: Pick<IAutoMovieMotionHumanSegment.IOverlay, "channels">[] =
    [];
  for (const { part, overlay } of overlays) {
    if (
      part.inputs.length !== 0 ||
      overlay.motion.contacts.length !== 0 ||
      earlier.some((prior): boolean => shares(prior, overlay))
    )
      return undefined;
    const writers: OverlayTrack[] = [];
    for (const track of orderHumanTracks(part.tracks, [])) {
      if (track.type !== "joint" && track.type !== "posture") return undefined;
      if (
        track.type === "joint"
          ? !humanChannelCovers(overlay.channels, track.bone)
          : track.channels.some(
              (channel): boolean =>
                channel === "root" ||
                !humanChannelClaims(overlay.channels, channel),
            )
      )
        return undefined;
      const next: number = rankHumanTrack(track);
      if (next < rank) return undefined;
      rank = next;
      writers.push(track);
    }
    earlier.push(overlay);
    independent.push(writers);
  }
  return independent;
}
