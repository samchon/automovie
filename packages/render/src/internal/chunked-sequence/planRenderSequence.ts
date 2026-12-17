import {
  AutoMovieCoreEditorial,
  AutoMovieCoreFrameClock,
  AutoMovieCorePlayback,
} from "@automovie/core";
import type {
  IAutoMoviePlanSequenceRenderProps,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePreparePlaybackTimeline,
  IAutoMovieSequenceRenderPlan,
} from "@automovie/interface";

import { frameName } from "../capture-guides/frameName";
import { renderPathStem } from "../capture-layout/renderPathStem";
import { ffmpegArgs } from "../encoded-media/ffmpegArgs";
import { framePattern } from "../encoded-media/framePattern";
import { buildEncodedFrameTimes } from "../encoded-timing/buildEncodedFrameTimes";
import { frameSamples } from "./frameSamples";
import { transitionSpans } from "./transitionSpans";

/**
 * Build the render-layer manifest for a committed sequence. The output FPS is
 * controlled by the render spec; the cut's fps is preserved as editorial
 * metadata. Trim, playback-rate and transition arithmetic is delegated to the
 * engine playback timeline, then copied into the manifest so the capture host
 * has no hidden timing rules.
 */
export function planRenderSequence(
  props: IAutoMoviePlanSequenceRenderProps,
): IAutoMovieSequenceRenderPlan {
  if (props.spec.target !== props.sequence.id)
    throw new Error(
      `render spec target "${props.spec.target}" must equal sequence "${props.sequence.id}"`,
    );

  const playback: IAutoMoviePreparePlaybackTimeline.IResult =
    AutoMovieCorePlayback.preparePlaybackTimeline(props.sequence, props.shots);
  const timeline: IAutoMoviePlaybackTimeline = playback.timeline;
  const fps: number = props.spec.frameFormat.fps;
  const grid: AutoMovieCoreFrameClock.ISchedule | null =
    fps > 0 && Number.isFinite(fps)
      ? AutoMovieCoreFrameClock.preparePlayback(fps).schedule(timeline)
      : null;
  const times: number[] = grid === null
    ? buildEncodedFrameTimes(fps, timeline.runtime)
    : Array.from({ length: grid.frames }, (_: unknown, index: number): number =>
        grid.seconds(index),
      );
  if (times.length === 0)
    throw new Error(
      `planSequenceRender requires at least one frame; fps ${props.spec.frameFormat.fps} and duration ${timeline.runtime} produced zero frames`,
    );

  const stem: string = renderPathStem(props.sequence.id);
  const frameDir: string = props.frameDir ?? `frames/${stem}`;
  const outputPath: string = props.outputPath ?? `${stem}.mp4`;
  const inputPattern: string = `${frameDir}/${framePattern()}`;
  const editorialMarkers: IAutoMoviePlaybackEditorialMarker[] =
    AutoMovieCoreEditorial.sequenceEditorialMarkerTimeline(
      props.sequence,
      playback,
    );
  return {
    target: { kind: "sequence", id: props.sequence.id },
    ...(editorialMarkers.length === 0 ? {} : { editorialMarkers }),
    sequenceFps: props.sequence.fps,
    renderFps: props.spec.frameFormat.fps,
    durationSeconds: timeline.runtime,
    frameCount: times.length,
    times,
    shots: timeline.entries.map(
      (
        entry: IAutoMoviePlaybackTimeline["entries"][number],
      ): IAutoMovieSequenceRenderPlan["shots"][number] => ({
        entry: entry.entry,
        shot: entry.shot,
        start: entry.start,
        end: entry.start + entry.played,
        played: entry.played,
        offset: entry.offset,
        trim: props.sequence.shots[entry.entry]!.trim,
        ...(entry.playbackRate === undefined
          ? {}
          : { playbackRate: entry.playbackRate }),
      }),
    ),
    transitionSpans: transitionSpans(props.sequence, timeline),
    frames: frameSamples(props.sequence, timeline, times, frameDir),
    frameDir,
    firstFrame: `${frameDir}/${frameName(0)}`,
    lastFrame: `${frameDir}/${frameName(times.length - 1)}`,
    inputPattern,
    outputPath,
    ffmpegArgs: ffmpegArgs(props.spec, inputPattern, outputPath),
  };
}
