import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeHumanSegment } from "./composeHumanSegment";
import { prepareReadPreparedLimbFrame } from "../../internal/prepared-track-sampling/prepareReadPreparedLimbFrame";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";

/*
 * A placed action's own world-space limb point before fitting, for a reader
 * comparing that request with the displayed limb. Later tracks take priority
 * while their intervals hold.
 */
export function prepareAuthoredLimbPoint(
  { motion, offset }: Pick<composeHumanSegment.ISegment, "motion" | "offset">,
  limb: AutoMovieHumanLimb,
): (t: number) => IAutoMovieVector3 | undefined {
  const tracks: IAuthoredLimbPoint[] = motion.tracks.flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): IAuthoredLimbPoint[] =>
      track.type === "limb" &&
      track.limb === limb &&
      track.input === undefined &&
      track.on === undefined
        ? [authoredLimbPoint(track)]
        : [],
  );
  const active: (t: number) => IAuthoredLimbPoint | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(tracks.reverse());
  return (t: number): IAutoMovieVector3 | undefined => {
    const local: number = t - offset;
    return active(local)?.point(local);
  };
}

/** Keep the diagnostic's reference on the same wrist frame as playback. */
function authoredLimbPoint(
  track: IAutoMovieMotionHumanPreparedLimb,
): IAuthoredLimbPoint {
  const point: (t: number) => IAutoMovieVector3 =
    track.pivot === undefined
      ? prepareReadPreparedVector(track.position)
      : prepareAuthoredPivotPoint(track);
  return { start: track.start, end: track.end, point };
}

function prepareAuthoredPivotPoint(
  track: IAutoMovieMotionHumanPreparedLimb,
): (t: number) => IAutoMovieVector3 {
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(track);
  return (t: number): IAutoMovieVector3 => read(t).position;
}

/*
 * The point a limb track asks for over its action interval.
 */
interface IAuthoredLimbPoint extends AutoMovieEngineKeyframeSearch.IInterval {
  /* The point at an action second. */
  point: (t: number) => IAutoMovieVector3;
}
