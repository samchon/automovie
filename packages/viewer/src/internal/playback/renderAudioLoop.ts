import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { playAudioCues } from "./playAudioCues";

/**
 * Mix one pass of a repeated interval at the playback rate.
 *
 * The buffer holds every whole sample of the pass; the caller repeats it at the
 * pass's exact length, so passes do not drift by the rounding. It has the two
 * channels that every cue's stereo panner gives.
 */
export async function renderAudioLoop(
  props: IRenderAudioLoopProps,
): Promise<AudioBuffer> {
  const { decoded, cues, rate, loop }: IRenderAudioLoopProps = props;
  const frameCount: number = Math.max(
    1,
    Math.ceil(((loop.end - loop.start) / rate) * props.sampleRate),
  );
  const context: OfflineAudioContext = props.createOfflineContext
    ? props.createOfflineContext(2, frameCount, props.sampleRate)
    : new OfflineAudioContext(2, frameCount, props.sampleRate);
  if (cues.length !== 0) {
    const playing: ReturnType<typeof playAudioCues> = playAudioCues({
      ...{ context, decoded, cues },
      clock: {
        clock: props.clock ?? cues[0]!.clock,
        interval: [loop.start, loop.end],
        second: loop.start,
        grid: null,
        rate,
        mode: "once",
        playing: true,
      },
    });
    const findings: readonly AutoMovieViewerAudio.IFinding[] = [
      ...(playing.success ? [] : playing.errors),
      ...(playing.warnings ?? []),
    ];
    if (playing.value !== null) {
      const stop = playing.value;
      let buffer: AudioBuffer;
      try {
        if (findings.length > 0) props.report?.(findings);
        buffer = await context.startRendering();
      } catch (error) {
        return AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
      }
      stop();
      return buffer;
    }
    if (findings.length > 0) props.report?.(findings);
  }
  return context.startRendering();
}

interface IRenderAudioLoopProps extends Pick<
  AutoMovieViewerAudio.ISourceRequest,
  "decoded" | "cues" | "clock" | "report"
> {
  /** Film seconds per wall second. */
  readonly rate: number;

  /** The repeated film seconds. */
  readonly loop: Readonly<AutoMovieViewerTransport.IRange>;

  /** Samples per second of the playing context. */
  readonly sampleRate: number;

  /** Local offline context factory (defaults to global `OfflineAudioContext`). */
  readonly createOfflineContext?: (
    channels: number,
    length: number,
    sampleRate: number,
  ) => OfflineAudioContext;
}
