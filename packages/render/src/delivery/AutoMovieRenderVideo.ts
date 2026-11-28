import {
  type IAutoMovieDrawnVideoResult,
  type IAutoMoviePlanAlphaWrapProps,
  type IAutoMoviePlanVideoEncodingProps,
  type IAutoMoviePlanVideoEncodingResult,
  type IAutoMovieRenderAdapters,
  type IAutoMovieRenderAndSeeRequest,
  type IAutoMovieRenderAndSeeResult,
  type IAutoMovieRenderResult,
  type IAutoMovieRenderSpec,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../draw/IAutoMovieRenderDrawnVideoProps";
import { renderDrawnVideo as renderDrawnVideoImplementation } from "../draw/internal/renderDrawnVideo";
import { renderAndSee as renderAndSeeImplementation } from "../internal/renderAndSee";
import { renderVideo as renderVideoImplementation } from "../internal/renderVideo";
import { planAlphaWrap as planAlphaWrapImplementation } from "./internal/planAlphaWrap";
import { planVideoEncoding as planVideoEncodingImplementation } from "./internal/planVideoEncoding";
import { videoFrameRate as videoFrameRateImplementation } from "./internal/videoFrameRate";

/** Public operations for Auto Movie Render Video. */
export namespace AutoMovieRenderVideo {
  /**
   * Render a clip and return the encoded output plus explicit frame artifacts.
   * The function still performs only deterministic orchestration over injected
   * host I/O; its value is the metadata contract that lets an agent inspect
   * what was captured without guessing paths or sample times.
   */
  export function renderAndSee(
    request: IAutoMovieRenderAndSeeRequest,
  ): Promise<IAutoMovieRenderAndSeeResult> {
    return renderAndSeeImplementation(request);
  }

  /**
   * Render a clip of `durationSeconds` into a video, deterministically: compute
   * the frame schedule, capture each frame through the host adapter at its
   * exact `t = i / fps`, then encode the sequence with the pinned ffmpeg args.
   *
   * The schedule and effect order are deterministic; pixel and encoder output
   * depend on the supplied host. The host also owns file and task cleanup when
   * capture or encoding fails.
   */
  export function render(
    spec: IAutoMovieRenderSpec,
    durationSeconds: number,
    dir: string,
    outputPath: string,
    adapters: IAutoMovieRenderAdapters,
  ): Promise<IAutoMovieRenderResult> {
    return renderVideoImplementation(
      spec,
      durationSeconds,
      dir,
      outputPath,
      adapters,
    );
  }

  /** Return FFmpeg's exact rational presentation rate for a numeric frame rate. */
  export function frameRate(
    fps: number,
  ): IAutoMoviePlanVideoEncodingResult["frameRate"] {
    return videoFrameRateImplementation(fps);
  }

  /**
   * Draw and encode every native frame on the subject's clock.
   *
   * Write each frame through the supplied host before encoding. The host can
   * observe completed writes and a partial scene audit after interrupted
   * drawing. A partial audit counts only observations on the output grid it
   * actually visited. File retention belongs to the host.
   */
  export function renderDrawnVideo(
    props: IAutoMovieRenderDrawnVideoProps,
  ): Promise<IAutoMovieDrawnVideoResult> {
    return renderDrawnVideoImplementation(props);
  }
  /** Plan a lossless, silent QuickTime wrapper for transparent PNG frames. */
  export function planAlphaWrap(props: IAutoMoviePlanAlphaWrapProps): string[] {
    return planAlphaWrapImplementation(props);
  }

  /**
   * Admit a drawn video's exact clock and raster and plan the one FFmpeg run
   * that encodes its frames, with an optional soundtrack.
   *
   * The frame count is `durationSeconds × fps` and must be a whole number from
   * 1 to a million, so the clock has no partial frame to round. The raster must
   * be positive and even on both sides, which the `yuv420p` chroma layout
   * needs. The encoder and following audit share the exact rational rate
   * selected for the commissioned numeric frame rate. The arguments are
   * `ffmpegArgs` over the frame pattern in `frameDir` (BT.709 full-range
   * samples tagged as sRGB, no B-frames), quiet below warnings, with the movie
   * and video track timescales both set to the exact rate's numerator so a
   * frame lasts its denominator in ticks and the movie clock never rounds the
   * runtime, four encoder threads and the `medium` preset, `-frames:v` and `-t`
   * pinned to the clock, and the video stream mapped explicitly; a soundtrack
   * is the second input, padded with silence (`apad`) and cut at the clock as
   * 48 kHz stereo AAC at 192 kb/s, and without one the output has no audio
   * stream.
   *
   * It throws naming what is refused: a clock that is not a whole number of
   * frames in range, an odd or empty raster, and a blank soundtrack path.
   */
  export function planVideoEncoding(
    props: IAutoMoviePlanVideoEncodingProps,
  ): IAutoMoviePlanVideoEncodingResult {
    return planVideoEncodingImplementation(props);
  }
}
