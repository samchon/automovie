import type {
  IAutoMovieControlRecordLandmark,
  IAutoMovieWholeBodyLandmark,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";

/**
 * Count, per bound landmark in binding order, the frames the whole-body pose
 * channel ended it in each state.
 *
 * @param frames Each frame's states, every one in binding order.
 */
export function recordControlLandmarks(
  landmarks: readonly IAutoMovieWholeBodyLandmark[],
  frames: readonly (readonly IAutoMovieWholeBodyLandmarkState[])[],
): IAutoMovieControlRecordLandmark[] {
  return landmarks.map(
    (
      { index, site }: IAutoMovieWholeBodyLandmark,
      order: number,
    ): IAutoMovieControlRecordLandmark => {
      const counts: IAutoMovieControlRecordLandmark = {
        index,
        path: site.path,
        drawn: 0,
        hidden: 0,
        unavailable: 0,
        undrawn: 0,
      };
      for (const states of frames) ++counts[states[order]!.state];
      return counts;
    },
  );
}
