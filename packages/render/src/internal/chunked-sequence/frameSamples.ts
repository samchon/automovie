import { AutoMovieEnginePlayback } from "@automovie/engine";
import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequence,
  IAutoMovieSequenceRenderFrame,
} from "@automovie/interface";

import { frameName } from "../capture-guides/frameName";

/**
 * Resolve every output frame in one forward sweep. Frame times come from
 * frameTimes (`i / fps`, strictly increasing), so a single
 * playbackCursor walks the timeline once, O(frames + entries) instead of
 * a per-frame scan, landing on the same live entry a per-frame resolve would,
 * so the samples are byte-identical.
 */
export function frameSamples(
  sequence: IAutoMovieSequence,
  timeline: IAutoMoviePlaybackTimeline,
  times: number[],
  frameDir: string,
): IAutoMovieSequenceRenderFrame[] {
  const cursor: ReturnType<typeof AutoMovieEnginePlayback.playbackCursor> =
    AutoMovieEnginePlayback.playbackCursor(sequence, timeline);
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
