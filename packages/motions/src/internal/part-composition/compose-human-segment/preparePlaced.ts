import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";
import type { ISegment } from "./ISegment";
import { written } from "./written";

/**
 * Write the joints an action places in their displayed frame over the posture
 * displayed, last of all (`IAutoMovieMotionHumanPreparedPosture.placed`); they
 * stand for the body the action was prepared for, not for a narrowed one.
 */
export function preparePlaced(
  {
    context,
    offset: start,
  }: Pick<ISegment, "offset"> & { context: Pick<ISegment["context"], "body"> },
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  body: IAutoMovieMotionHumanBody,
):
  | ((
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanPosture)
  | undefined {
  if (body !== context.body) return undefined;
  const writers: readonly NonNullable<
    IAutoMovieMotionHumanPreparedPosture["placed"]
  >[] = tracks.flatMap(
    (
      track: IAutoMovieMotionHumanPreparedTrack,
    ): readonly NonNullable<IAutoMovieMotionHumanPreparedPosture["placed"]>[] =>
      track.type === "posture" && track.placed !== undefined
        ? [track.placed]
        : [],
  );
  if (writers.length === 0) return undefined;
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture =>
    writers.reduce(
      (
        shown: IAutoMovieMotionHumanPosture,
        place: NonNullable<IAutoMovieMotionHumanPreparedPosture["placed"]>,
      ): IAutoMovieMotionHumanPosture => {
        const pose: IAutoMoviePose | undefined = place(t - start, posed(shown));
        return pose === undefined ? shown : written(shown, pose);
      },
      posture,
    );
}
