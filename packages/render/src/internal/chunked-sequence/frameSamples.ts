import { AutoMovieCorePlayback } from "@automovie/core";
import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceRenderFrame,
} from "@automovie/interface";

import { frameName } from "../capture-guides/frameName";

/**
 * Resolve each output frame in one sweep. At a whole-frame hard cut the
 * caller supplies the original editorial second. All other sample times stay
 * on the output clock. The cursor advances through each occurrence once.
 */
export function frameSamples(
  sequence: IAutoMovieSequenceDisplay,
  timeline: IAutoMoviePlaybackTimeline,
  times: number[],
  frameDir: string,
): IAutoMovieSequenceRenderFrame[] {
  const cursor: ReturnType<typeof AutoMovieCorePlayback.playbackCursor> =
    AutoMovieCorePlayback.playbackCursor(sequence, timeline);
  return times.map(
    (time: number, index: number): IAutoMovieSequenceRenderFrame => {
      const sample: ReturnType<typeof cursor> = cursor(time);
      return {
        index,
        timeSeconds: time,
        path: `${frameDir}/${frameName(index)}`,
        shot: sample.shot,
        shotTimeSeconds: sample.time,
        blend:
          sample.blend === null
            ? null
            : {
                shot: sample.blend.shot,
                shotTimeSeconds: sample.blend.time,
                alpha: sample.blend.alpha,
                kind: sample.blend.kind,
              },
      };
    },
  );
}
