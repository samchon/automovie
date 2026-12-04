import {
  AutoMovieEngineEditorial,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  AutoMovieGuidePass,
  IAutoMoviePlanChunkedSequenceRenderProps,
  IAutoMoviePlanSequenceRenderProps,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePreparePlaybackTimeline,
  IAutoMovieRenderChunk,
  IAutoMovieRenderChunkPlan,
  IAutoMovieRenderPassManifest,
  IAutoMovieRenderSpec,
  IAutoMovieSequence,
  IAutoMovieSequenceRenderAdapters,
  IAutoMovieSequenceRenderAndSeeRequest,
  IAutoMovieSequenceRenderAndSeeResult,
  IAutoMovieSequenceRenderFrame,
  IAutoMovieSequenceRenderPlan,
  IAutoMovieSequenceRenderResult,
  IAutoMovieSequenceRenderTransitionSpan,
} from "@automovie/interface";

import { AutoMovieRenderMedia } from "../capture/AutoMovieRenderMedia";
import { framePattern } from "../framePattern";
import { ffmpegArgs } from "../internal/encoded-media/ffmpegArgs";
import { guidePassFramePattern } from "../internal/capture-guides/guidePassFramePattern";
import { normalizeGuidePasses } from "../internal/capture-guides/normalizeGuidePasses";
import { planGuidePassOutputs } from "../internal/capture-guides/planGuidePassOutputs";
import { renderPathStem } from "../renderPathStem";
import { AutoMovieRenderScrub } from "../timing/AutoMovieRenderScrub";

/** Public operations for Auto Movie Render Sequence. */
export namespace AutoMovieRenderSequence {
  /**
   * Build the render-layer manifest for a committed sequence. The output FPS is
   * controlled by the render spec; the cut's fps is preserved as editorial
   * metadata. Trim, playback-rate and transition arithmetic is delegated to the
   * engine playback timeline, then copied into the manifest so the capture host
   * has no hidden timing rules.
   */
  export function plan(
    props: IAutoMoviePlanSequenceRenderProps,
  ): IAutoMovieSequenceRenderPlan {
    if (props.spec.target !== props.sequence.id)
      throw new Error(
        `render spec target "${props.spec.target}" must equal sequence "${props.sequence.id}"`,
      );

    const playback: IAutoMoviePreparePlaybackTimeline.IResult =
      AutoMovieEnginePlayback.preparePlaybackTimeline(
        props.sequence,
        props.shots,
      );
    const timeline: IAutoMoviePlaybackTimeline = playback.timeline;
    const times: number[] = AutoMovieRenderScrub.frameTimes(
      props.spec.frameFormat.fps,
      timeline.runtime,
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
      AutoMovieEngineEditorial.sequenceEditorialMarkerTimeline(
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
      firstFrame: `${frameDir}/${AutoMovieRenderMedia.frameName(0)}`,
      lastFrame: `${frameDir}/${AutoMovieRenderMedia.frameName(times.length - 1)}`,
      inputPattern,
      outputPath,
      ffmpegArgs: ffmpegArgs(props.spec, inputPattern, outputPath),
    };
  }

  /**
   * Render a prepared sequence manifest: capture each resolved frame sample in
   * order, then encode the planned frame sequence with the planned ffmpeg args.
   * This is the sequence-level analogue of `renderVideo`, but the capture host
   * gets sequence semantics rather than only a clip-local second.
   */
  export async function render(
    plan: IAutoMovieSequenceRenderPlan,
    adapters: IAutoMovieSequenceRenderAdapters,
  ): Promise<IAutoMovieSequenceRenderResult> {
    const frames: IAutoMovieSequenceRenderFrame[] = [];
    for (const frame of plan.frames)
      frames.push({
        ...frame,
        path: await adapters.captureFrame(frame, plan),
      });
    const output: string = await adapters.encode(
      plan.ffmpegArgs,
      plan.outputPath,
    );
    return {
      output,
      frameCount: frames.length,
      times: plan.times,
      frames,
      frameDir: plan.frameDir,
      inputPattern: plan.inputPattern,
      ffmpegArgs: plan.ffmpegArgs,
      plan,
    };
  }

  /**
   * Build a sequence render manifest, execute it through host adapters, and
   * return an artifact an agent can inspect without recomputing the cut.
   */
  export async function renderAndSee(
    request: IAutoMovieSequenceRenderAndSeeRequest,
  ): Promise<IAutoMovieSequenceRenderAndSeeResult> {
    const plan: ReturnType<typeof AutoMovieRenderSequence.plan> = AutoMovieRenderSequence.plan(
      {
        sequence: request.sequence,
        shots: request.shots,
        spec: request.spec,
        frameDir: request.frameDir,
        outputPath: request.outputPath,
      },
    );
    return {
      spec: { ...request.spec },
      sequence: { id: request.sequence.id, fps: request.sequence.fps },
      ...(await AutoMovieRenderSequence.render(plan, request.adapters)),
    };
  }

  /**
   * Split a `planSequenceRender` manifest into `chunkFrames`-sized, independently
   * renderable chunks and the plan to concatenate them.
   *
   * Chunks are frame-atomic: chunk `i` holds the whole plan's frames `[i *
   * chunkFrames, (i + 1) * chunkFrames)`, the last one clipped to the total. A
   * transition's blend is already baked into each frame's `blend`, so a
   * transition that straddles a boundary is split between frames with each frame
   * keeping its blend, and concatenating the chunks reproduces the whole render
   * frame for frame. Running chunks in parallel or on a farm is a host concern.
   * The plan holds every frame of the render; only capture and encoding are
   * bounded per chunk.
   *
   * When `passes` is given, every chunk also plans its per-pass frame paths
   * through `planGuidePassOutputs`, with chunk-local indices, and the plan gains
   * one {@link IAutoMovieRenderPassManifest} per pass. Omitting `passes` omits
   * every pass field; an empty list plans empty pass sets; an unknown pass name
   * throws before any chunk is built. Throws when `chunkFrames` is not a positive
   * integer.
   *
   * `planProductionRenderJob` partitions frames with the same arithmetic but a
   * different contract, restarting its index per deliverable and admitting only
   * safe integers, so the two do not share a helper.
   */
  export function planChunked(
    props: IAutoMoviePlanChunkedSequenceRenderProps,
  ): IAutoMovieRenderChunkPlan {
    const plan: IAutoMovieSequenceRenderPlan = props.plan;
    const spec: IAutoMovieRenderSpec = props.spec;
    const chunkFrames: number = props.chunkFrames;
    if (chunkFrames <= 0)
      throw new Error(
        `chunkFrames must be a positive integer, but was ${chunkFrames}`,
      );
    const passes: AutoMovieGuidePass[] | undefined =
      props.passes === undefined
        ? undefined
        : normalizeGuidePasses(props.passes);

    const chunkCount: number = Math.ceil(plan.frames.length / chunkFrames);
    const pad: number = String(Math.max(chunkCount - 1, 0)).length;

    const chunks: IAutoMovieRenderChunk[] = Array.from(
      { length: chunkCount },
      (_: unknown, index: number): IAutoMovieRenderChunk => {
        const frameStart: number = index * chunkFrames;
        const frameEnd: number = Math.min(
          frameStart + chunkFrames,
          plan.frames.length,
        );
        const slice: IAutoMovieSequenceRenderFrame[] = plan.frames.slice(
          frameStart,
          frameEnd,
        );
        const label: string = `chunk_${String(index).padStart(pad, "0")}`;
        const frameDir: string = `${plan.frameDir}/${label}`;
        const frames: IAutoMovieSequenceRenderFrame[] = slice.map(
          (
            frame: IAutoMovieSequenceRenderFrame,
            local: number,
          ): IAutoMovieSequenceRenderFrame => ({
            ...frame,
            index: local,
            path: `${frameDir}/${AutoMovieRenderMedia.frameName(local)}`,
          }),
        );
        const inputPattern: string = `${frameDir}/${framePattern()}`;
        const outputPath: string = taggedOutput(plan.outputPath, label);
        return {
          index,
          frameStart,
          frameEnd,
          frameCount: frames.length,
          startSeconds: slice[0]!.timeSeconds,
          endSeconds: slice[slice.length - 1]!.timeSeconds,
          frames,
          frameDir,
          firstFrame: `${frameDir}/${AutoMovieRenderMedia.frameName(0)}`,
          lastFrame: `${frameDir}/${AutoMovieRenderMedia.frameName(frames.length - 1)}`,
          inputPattern,
          outputPath,
          ffmpegArgs: ffmpegArgs(spec, inputPattern, outputPath),
          ...(passes === undefined
            ? {}
            : {
                passOutputs: planGuidePassOutputs({
                  frameDir,
                  frameCount: frames.length,
                  passes,
                }),
              }),
        };
      },
    );

    const chunkOutputs: string[] = chunks.map(
      (chunk: IAutoMovieRenderChunk): string => chunk.outputPath,
    );
    const concatListPath: string = `${plan.outputPath}.concat.txt`;
    // The concat demuxer resolves a relative entry against the list file's
    // directory, and `taggedOutput` keeps every chunk beside the list, so entries
    // are basenames; a directory-qualified entry would resolve twice.
    const concatListLines: string[] = chunkOutputs.map(
      (output: string): string => `file '${escapeConcatEntry(baseName(output))}'`,
    );
    return {
      target: plan.target,
      renderFps: plan.renderFps,
      frameCount: plan.frames.length,
      chunkFrames,
      chunkCount,
      chunks,
      ...(passes === undefined
        ? {}
        : {
            passManifests: passes.map(
              (pass: AutoMovieGuidePass): IAutoMovieRenderPassManifest => ({
                pass,
                chunkFrameDirs: chunks.map(
                  (chunk: IAutoMovieRenderChunk): string => chunk.frameDir,
                ),
                inputPatterns: chunks.map(
                  (chunk: IAutoMovieRenderChunk): string =>
                    `${chunk.frameDir}/${guidePassFramePattern(pass)}`,
                ),
                frameCount: plan.frames.length,
              }),
            ),
          }),
      reassembly: {
        outputPath: plan.outputPath,
        chunkOutputs,
        concatListPath,
        concatListLines,
        ffmpegArgs: [
          "-y",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          concatListPath,
          "-c",
          "copy",
          plan.outputPath,
        ],
      },
    };
  }
}

function transitionSpans(
  sequence: IAutoMovieSequence,
  timeline: IAutoMoviePlaybackTimeline,
): IAutoMovieSequenceRenderTransitionSpan[] {
  return timeline.entries.flatMap(
    (
      entry: IAutoMoviePlaybackTimeline["entries"][number],
    ): IAutoMovieSequenceRenderTransitionSpan[] => {
      const transition: IAutoMovieSequence["shots"][number]["transition"] =
        sequence.shots[entry.entry]!.transition;
      if (transition === null) return [];
      const outgoing: IAutoMoviePlaybackTimeline["entries"][number] =
        timeline.entries[entry.entry - 1]!;
      return [
        {
          entry: entry.entry,
          from: outgoing.shot,
          to: entry.shot,
          kind: transition.kind,
          start: entry.start,
          end: entry.start + transition.duration,
          duration: transition.duration,
        },
      ];
    },
  );
}

/*
 * Resolve every output frame in one forward sweep. Frame times come from
 * frameTimes (`i / fps`, strictly increasing), so a single
 * playbackCursor walks the timeline once, O(frames + entries) instead of
 * a per-frame scan, landing on the same live entry a per-frame resolve would,
 * so the samples are byte-identical.
 */
function frameSamples(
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
        path: `${frameDir}/${AutoMovieRenderMedia.frameName(index)}`,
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

/*
 * The path's last segment, after the final `/` or `\`.
 */
function baseName(path: string): string {
  return path.slice(
    Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1,
  );
}

/*
 * Escape one concat-demuxer entry for its single-quoted file line. A quoted
 * string cannot contain `'`, so each apostrophe closes the quote, emits an
 * escaped quote, and reopens it (`'` becomes `'\''`), the grammar ffmpeg's
 * `av_get_token` parses.
 */
function escapeConcatEntry(name: string): string {
  return name.replace(/'/g, "'\\''");
}

/*
 * Insert a `.<label>` tag before the output's extension, or append it when the
 * basename has none. The extension dot is searched only within the basename, so
 * a dotted directory such as `out.v2/render` tags the file, not the directory.
 */
function taggedOutput(output: string, label: string): string {
  const dot: number = output.lastIndexOf(".");
  const separator: number = Math.max(
    output.lastIndexOf("/"),
    output.lastIndexOf("\\"),
  );
  return dot <= separator
    ? `${output}.${label}`
    : `${output.slice(0, dot)}.${label}${output.slice(dot)}`;
}
