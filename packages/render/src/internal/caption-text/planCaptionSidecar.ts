import { AutoMovieEngineEditorial, AutoMovieEnginePlayback } from "@automovie/engine";
import type {
  IAutoMovieBeatCaption,
  IAutoMovieCaptionEntry,
  IAutoMovieCaptionSidecar,
  IAutoMoviePlanCaptionSidecarProps,
  IAutoMoviePlaybackTimeline,
  IAutoMovieScript,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";
import { shotBeat } from "../production-scheduling/shotBeat";
import { AutoMovieRenderScrub } from "../../timing/AutoMovieRenderScrub";
import { buildBeatCaptions } from "./buildBeatCaptions";

/**
 * Plan caption spans on the sequence's exact output-frame clock. Transition
 * frames belong to the shot shown most; missing authored captions stay null.
 *
 * @param props The script, sequence, shots and output frame rate.
 * @returns One caption entry per continuous beat span.
 */
export function planCaptionSidecar(
  props: IAutoMoviePlanCaptionSidecarProps,
): IAutoMovieCaptionSidecar {
  const script: IAutoMovieScript = props.script;
  const sequence: IAutoMovieSequence = props.sequence;
  const shots: IAutoMovieShot[] = props.shots;
  const fps: number = props.fps;
  if (fps <= 0) throw new Error(`fps must be > 0, but was ${fps}`);

  const timeline: IAutoMoviePlaybackTimeline =
    AutoMovieEngineEditorial.sequenceTimeline(sequence, shots);
  const times: number[] = AutoMovieRenderScrub.frameTimes(
    fps,
    timeline.runtime,
  );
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
      AutoMovieEnginePlayback.playbackShownLayer(
        AutoMovieEnginePlayback.playbackLayersAt(sequence, timeline, time),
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
