import type {
  IAutoMovieDrawResult,
  IAutoMovieDrawnPicture,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionView,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import type { IAutoMovieRenderPreviewProps } from "../../draw/IAutoMovieRenderPreviewProps";
import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import { readInspectionView } from "../inspection-identity/readInspectionView";
import { hashRasterImage } from "../raster-processing/hashRasterImage";
import { planVideoRawPipeEncoding } from "./planVideoRawPipeEncoding";
import { refuseVideoEncoding } from "./refuseVideoEncoding";
import { slowFrameRate } from "./slowFrameRate";
import { videoBackendFailure } from "./videoBackendFailure";

/**
 * Stream a review view using an independent source and presentation clock.
 *
 * Sample at `from + index / fps` while the instant lies before `to`. Give
 * the encoder each picture once at `fps * slowMotion` with no soundtrack.
 * Invoke no delivery checks or publication steps. On failure, release the
 * encoder before returning the draw or encode error to the host.
 */
export async function renderPreview(
  props: IAutoMovieRenderPreviewProps,
): Promise<IAutoMovieResult<IAutoMovieDrawnVideoResult, IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError, null>> {
  const { from, to, fps, slowMotion, width, height }: IAutoMovieRenderPreviewProps =
    props;
  if (from < 0 || to <= from || to > props.session.subject.durationSeconds)
    return refuseVideoEncoding(
      "preview-range", "$input", { from, to },
      "An increasing interval within the subject's duration.",
      "The preview interval must lie within the subject's duration",
      "Choose a source interval within the subject's duration.",
    );
  if (fps <= 0 || slowMotion <= 0 || slowMotion > 1)
    return refuseVideoEncoding(
      "frame-rate", "$input", { fps, slowMotion },
      "A positive frame rate and a playback speed above zero and at most one.",
      "A preview requires a positive frame rate and speed in (0, 1]",
      "Adjust the frame rate or playback speed.",
    );

  const count: number = withFrameGrid(fps, (grid) => {
    const end: number = grid.frame(to - from, "ceiling");
    return end > 0 && from + grid.seconds(end - 1) >= to ? end - 1 : end;
  });
  if (count < 1)
    return refuseVideoEncoding(
      "clock", "$input", { from, to, fps, frameCount: count },
      "A preview containing at least one frame.",
      "A preview requires at least one frame",
      "Adjust the interval or frame rate.",
    );
  const playback: number = slowFrameRate(fps, slowMotion);
  const planned = planVideoRawPipeEncoding({
    spec: { ...props.spec, frameFormat: { fps: playback, width, height } },
    durationSeconds: withFrameGrid(playback, (grid) => grid.seconds(count)),
    frameDir: "",
    outputPath: props.outputPath,
    audio: [],
  });
  if (!planned.success) return planned;
  const plan: IAutoMovieVideoEncodingPlan = planned.value;
  const reading = readInspectionView(props.view);
  if (!reading.success) return reading;
  const view: IAutoMovieInspectionView = reading.value;
  const times: readonly number[] = withFrameGrid(fps, (grid): number[] =>
    Array.from(
      { length: plan.frameCount },
      (_: unknown, index: number): number => from + grid.seconds(index),
    ),
  );
  const steadyFit: boolean = view.type === "named" && !view.follow;
  const clock: string = steadyFit ? `${from}/${fps}/${count}` : "";
  let encoder: IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession | undefined;
  let kind: "draw" | "encode" = "encode";
  let path: string = "$input.streamEncode.begin";
  let filmTime: number | undefined;
  const frames: IAutoMovieDrawnVideoResult["frames"] = [];
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  try {
    encoder = await props.streamEncode.begin(plan.args, {
      width,
      height,
      frameCount: plan.frameCount,
      frameRate: plan.frameRate,
      transparent: false,
    });
    for (let index: number = 0; index < plan.frameCount; ++index) {
      const seconds: number = times[index]!;
      kind = "draw";
      path = "$input.session.draw";
      filmTime = seconds;
      const {
        picture,
        result,
      }: Pick<IAutoMovieDrawnPicture, "picture"> & {
        readonly result?: Pick<IAutoMovieDrawResult, "diagnostics">;
      } =
        await props.session.draw(
          {
            seconds,
            view: props.view,
            request: props.request,
            width,
            height,
            // One framing for the whole clip needs every instant it holds.
            frame: !steadyFit ? [seconds] : index === 0 ? [...times] : [],
            ...(steadyFit && {
              framing: { type: index === 0 ? "prepare" : "reuse", clock },
            }),
            scale: 1,
            ...(props.overlay
              ? { drawInspectionDiagnostics: true, witnessWindow: {
                  start: index === 0 ? from : (times[index - 1]! + seconds) / 2,
                  end: index === plan.frameCount - 1 ? to : (seconds + times[index + 1]!) / 2,
                } }
              : { omitInspectionDiagnostics: true }),
          },
          `Preview frame ${index} at ${seconds} s`,
        );
      if (props.overlay && result?.diagnostics !== undefined)
        packets.push(result.diagnostics);
      kind = "encode";
      path = "$input.streamEncode.writeFrame";
      await encoder.writeFrame({
        rgba: new Uint8Array(
          picture.pixels.buffer,
          picture.pixels.byteOffset,
          picture.pixels.byteLength,
        ),
      });
      frames.push({
        index,
        seconds,
        file: props.outputPath,
        hash: hashRasterImage(picture),
      });
    }
    path = "$input.streamEncode.end";
    filmTime = undefined;
    await encoder.end({ frames });
  } catch (cause: unknown) {
    const errors: IAutoMovieVideoEncodingError[] = [
      videoBackendFailure(kind, path, cause, filmTime),
    ];
    try {
      await encoder?.abort();
    } catch (abort: unknown) {
      errors.push(
        videoBackendFailure("cleanup", "$input.streamEncode.abort", abort),
      );
    }
    return { success: false, value: null, errors };
  }
  const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
    packets.length === 0
      ? undefined
      : reduceInspectionEpisodes(packets);
  return {
    success: true,
    value: {
      frames,
      args: plan.args,
      frameRate: plan.frameRate,
      audio: plan.audio,
      ...(diagnostics === undefined ? {} : { diagnostics }),
    },
  };
}
