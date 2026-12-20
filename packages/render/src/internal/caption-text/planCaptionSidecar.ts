import { AutoMovieCoreEditorial, AutoMovieCorePlayback } from "@automovie/core";
import type {
  IAutoMovieBeatCaption,
  IAutoMovieCaptionEntry,
  IAutoMovieCaptionSidecar,
  IAutoMoviePlanCaptionSidecarProps,
  IAutoMoviePlaybackTimeline,
  IAutoMovieScript,
  IAutoMovieSequenceDisplay,
  IAutoMovieShotDisplay,
} from "@automovie/interface";

import { buildEncodedFrameTimes } from "../encoded-timing/buildEncodedFrameTimes";
import { shotBeat } from "../production-scheduling/shotBeat";
import { buildBeatCaptions } from "./buildBeatCaptions";

/**
 * Plan one caption entry per continuous beat span on the output frame grid.
 *
 * Give transition frames to the dominant shot. Keep missing captions null.
 */
export function planCaptionSidecar(
  props: IAutoMoviePlanCaptionSidecarProps,
): IAutoMovieCaptionSidecar {
  const script: IAutoMovieScript = props.script;
  const sequence: IAutoMovieSequenceDisplay = props.sequence;
  const shots: IAutoMovieShotDisplay[] = props.shots;
  const fps: number = props.fps;
  if (fps <= 0) throw new Error(`fps must be > 0, but was ${fps}`);

  const timeline: IAutoMoviePlaybackTimeline =
    AutoMovieCoreEditorial.sequenceTimeline(sequence, shots);
  const times: number[] = buildEncodedFrameTimes(fps, timeline.runtime);
  if (times.length === 0)
    throw new Error(
      `planCaptionSidecar requires at least one frame; fps ${fps} and duration ${timeline.runtime} produced zero frames`,
    );
  const captions: Map<string, IAutoMovieBeatCaption> = buildBeatCaptions(
    script,
  );
  const entries: IAutoMovieCaptionEntry[] = [];
  times.forEach((time: number, frame: number): void => {
    const beat: string = shotBeat(
      AutoMovieCorePlayback.playbackShownLayer(
        AutoMovieCorePlayback.playbackLayersAt(sequence, timeline, time),
      ).shot,
    );
    const last: IAutoMovieCaptionEntry | undefined =
      entries[entries.length - 1];
    if (last !== undefined && last.beat === beat) {
      last.frameEnd = frame + 1;
      return;
    }
    const authored: IAutoMovieBeatCaption | undefined = captions.get(beat);
    entries.push({
      frameStart: frame,
      frameEnd: frame + 1,
      beat,
      caption: authored?.caption ?? null,
      slug: authored?.slug ?? null,
    });
  });
  return { target: sequence.id, fps, frameCount: times.length, entries };
}
