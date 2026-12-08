import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISegment as IComposeHumanSegmentSegment } from "../part-composition/compose-human-segment/ISegment";
import type { IAuthoredLimbPoint } from "./prepare-authored-limb-point/IAuthoredLimbPoint";
import { authoredLimbPoint } from "./prepare-authored-limb-point/authoredLimbPoint";

/**
 * A placed action's own world-space limb point before fitting, for a reader
 * comparing that request with the displayed limb. Later tracks take priority
 * while their intervals hold.
 */
export function prepareAuthoredLimbPoint(
  { motion, offset }: Pick<IComposeHumanSegmentSegment, "motion" | "offset">,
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
