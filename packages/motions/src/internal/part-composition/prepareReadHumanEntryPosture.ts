import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { orderHumanTracks } from "../../internal/part-composition/orderHumanTracks";
import { rankHumanTrack } from "../../internal/part-composition/rankHumanTrack";
import { retimeHumanTrack } from "../../internal/prepared-motion-travel/retimeHumanTrack";
import { placeHumanTrackEnd } from "../prepared-track-sampling/placeHumanTrackEnd";
import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";
import { prepareWritePreparedJoint } from "../prepared-track-sampling/prepareWritePreparedJoint";

/*
 * Keep the full posture's goals open and apply the action's later joint writes.
 * The displayed pose and its rates come from the existing composed read.
 */
export function prepareReadHumanEntryPosture(
  body: IAutoMovieMotionHumanBody,
  { motion, offset }: Pick<IAutoMovieMotionHumanSegment, "motion" | "offset">,
  base: IAutoMovieMotionHumanPreparedPosture,
): (t: number) => IAutoMovieMotionHumanPosture {
  const { end }: typeof motion = motion;
  const last: number = offset + end;
  const rank: number = rankHumanTrack(base);
  const baseIndex: number = motion.tracks.indexOf(base);
  const later: readonly IAutoMovieMotionHumanPreparedTrack[] = motion.tracks.filter(
    (track: IAutoMovieMotionHumanPreparedTrack, i: number): boolean => {
      if (track.type !== "joint") return false;
      const phase: number = rankHumanTrack(track);
      return phase > rank || (phase === rank && i > baseIndex);
    },
  );
  const writers: readonly IWriter[] = orderHumanTracks(later, []).flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): IWriter[] => {
      if (track.type !== "joint") return [];
      const placed: IAutoMovieMotionHumanPreparedTrack = retimeHumanTrack(
        track,
        {
          offset,
          scale: 1,
          sourceEnd: end,
          targetEnd: end,
        },
      );
      if (placed.type !== "joint") return [];
      const window: IAutoMovieMotionHumanPreparedJoint = {
        ...placed,
        end: placeHumanTrackEnd(placed.end, last),
      };
      return [
        {
          active: prepareReadsPreparedTrack(window),
          write: prepareWritePreparedJoint(body, window),
        },
      ];
    },
  );
  return (t: number): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = base.read(
      Math.min(end, Math.max(0, t - offset)),
    );
    let joints: IAutoMovieMotionHumanPosture["joints"] | undefined;
    for (const { active, write } of writers)
      if (active(t, undefined)) write(t, (joints ??= { ...posture.joints }));
    return joints === undefined ? posture : { ...posture, joints };
  };
}

/* One joint's placed window and prepared write into the open posture. */
interface IWriter {
  active: ReturnType<typeof prepareReadsPreparedTrack>;
  write: ReturnType<typeof prepareWritePreparedJoint>;
}
