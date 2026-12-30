import type {
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionViewError,
  IAutoMoviePlanAlphaWrapProps,
  IAutoMoviePlanVideoEncodingProps,
  IAutoMovieProductionFrameRate,
  IAutoMovieRenderSpec,
  IAutoMovieResult,
  IAutoMovieSequenceRenderAdapters,
  IAutoMovieSequenceRenderAndSeeRequest,
  IAutoMovieSequenceRenderAndSeeResult,
  IAutoMovieSequenceRenderResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../draw/IAutoMovieRenderDrawnVideoProps";
import type { IAutoMovieRenderPreviewProps } from "../draw/IAutoMovieRenderPreviewProps";
import { DELIVERY_FORMATS as SHIPPED_FORMATS } from "../internal/encoded-media/DELIVERY_FORMATS";
import { mountFilmPlates } from "../internal/video-rendering/mountFilmPlates";
import { planVideoAlphaWrap } from "../internal/video-rendering/planVideoAlphaWrap";
import { planVideoEncoding as planVideoEncodingInternal } from "../internal/video-rendering/planVideoEncoding";
import { readVideoFrameRate } from "../internal/video-rendering/readVideoFrameRate";
import { renderDrawnVideo as renderDrawnVideoInternal } from "../internal/video-rendering/renderDrawnVideo";
import { renderPreview as renderPreviewInternal } from "../internal/video-rendering/renderPreview";
import { renderVideoSpec as renderInternal } from "../internal/video-rendering/renderVideoSpec";
import { renderVideoSpecAndSee as renderAndSeeInternal } from "../internal/video-rendering/renderVideoSpecAndSee";

/** Public operations for Auto Movie Render Video. */
export namespace AutoMovieRenderVideo {
  /** Mount an edit of full-frame PNG plates on the retained production clock. */
  export function mountPlates(
    ...args: Parameters<typeof mountFilmPlates>
  ): ReturnType<typeof mountFilmPlates> {
    return mountFilmPlates(...args);
  }

  /**
   * Render a clip and return the encoded output plus explicit frame artifacts.
   * The function still performs only deterministic orchestration over injected
   * host I/O; its value is the metadata contract that lets an agent inspect
   * what was captured without guessing paths or sample times.
   */
  export function renderAndSee(
    request: IAutoMovieSequenceRenderAndSeeRequest.IClip,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieSequenceRenderAndSeeResult,
      IAutoMovieVideoEncodingError,
      IAutoMovieSequenceRenderResult.ICapture | null
    >
  > {
    return renderAndSeeInternal(request);
  }

  /**
   * Render a clip of `durationSeconds` into a video, deterministically: plan it
   * as a sequence with one shot, capture each frame through the host adapter at
   * its exact `t = i / fps`, then encode the frames with the pinned ffmpeg args.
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
    adapters: IAutoMovieSequenceRenderAdapters,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieSequenceRenderResult,
      IAutoMovieVideoEncodingError,
      IAutoMovieSequenceRenderResult.ICapture | null
    >
  > {
    return renderInternal(spec, durationSeconds, dir, outputPath, adapters);
  }

  /** Return FFmpeg's exact rational presentation rate for a numeric frame rate. */
  export function frameRate(
    fps: number,
  ): IAutoMovieResult<IAutoMovieProductionFrameRate, IAutoMovieVideoEncodingError, null> {
    return readVideoFrameRate(fps);
  }

  /**
   * Draw and encode every native frame on the subject's clock.
   *
   * Write each frame through the supplied host before encoding. The host can
   * observe completed writes and a partial scene audit after interrupted
   * drawing. A partial audit counts only observations on the output grid it
   * actually visited. File retention belongs to the host.
   *
   * A completed video carries one warning for each picture that stays unchanged
   * for two seconds or longer, with its frames and seconds. The cause is
   * reported as unknown, because a held beat, a subject outside the frame and a
   * stalled drawing give the same pictures.
   */
  export function renderDrawnVideo(
    props: IAutoMovieRenderDrawnVideoProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieDrawnVideoResult,
      IAutoMovieVideoEncodingError,
      IAutoMovieDrawnVideoResult | null
    >
  > {
    return renderDrawnVideoInternal(props);
  }

  /**
   * Stream a silent diagnostic clip over the selected source interval.
   *
   * Sample from the inclusive source start at the requested frame rate and
   * stop before the source out-point. The encoder receives those pictures at
   * the frame rate scaled by playback speed. Each receipt keeps its exact
   * source second.
   *
   * Give each overlapping preview its own draw session so that the framing
   * prepared over one preview's interval stays available through its last sample.
   */
  export function renderPreview(
    props: IAutoMovieRenderPreviewProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieDrawnVideoResult,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    >
  > {
    return renderPreviewInternal(props);
  }
  /** Plan a lossless, silent QuickTime wrapper for transparent PNG frames. */
  export function planAlphaWrap(
    props: IAutoMoviePlanAlphaWrapProps,
  ): IAutoMovieResult<string[], IAutoMovieVideoEncodingError, null> {
    return planVideoAlphaWrap(props);
  }

  /**
   * Admit a drawn video's exact clock, raster and format and plan the one
   * FFmpeg run that encodes its frames, with an optional soundtrack.
   *
   * The frame count is `durationSeconds × fps` and must be a whole number of at
   * least one that a double holds exactly, so the clock has no partial frame to
   * round. The plan holds the count and the rate alone. The raster must be
   * positive and a whole number of the pixel format's colour samples, and the
   * container, codec, encoder and pixel format must go together. The encoder
   * and the following audit share the exact rational rate selected for the
   * commissioned numeric frame rate.
   *
   * The film is encoded as `spec.delivery` states, or without it as H.264 with
   * stereo AAC in MP4. The movie clock never rounds the runtime, the picture is
   * converted to the format's colour and tagged with it, and a soundtrack is
   * padded with silence and cut at the clock; without one, or in a format
   * without sound, the output has no audio stream.
   *
   * Findings identify an invalid clock, raster, format or soundtrack path.
   */
  export function planVideoEncoding(
    props: IAutoMoviePlanVideoEncodingProps,
  ): IAutoMovieResult<IAutoMovieVideoEncodingPlan, IAutoMovieVideoEncodingError, null> {
    return planVideoEncodingInternal(props);
  }

  /**
   * The delivery formats that ship, each to be named or to be copied and
   * changed: `h264`, `hevc-pq`, `prores-hq` and `av1`.
   */
  export const DELIVERY_FORMATS: typeof SHIPPED_FORMATS = SHIPPED_FORMATS;
}
