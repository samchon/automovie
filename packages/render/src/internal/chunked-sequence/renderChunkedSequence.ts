import type {
  IAutoMovieResult,
  IAutoMovieSequenceRenderAdapters,
  IAutoMovieSequenceRenderPlan,
  IAutoMovieSequenceRenderResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { videoBackendFailure } from "../video-rendering/videoBackendFailure";

/**
 * Render a prepared manifest: capture each resolved frame sample in order, then
 * encode the planned frames with the planned ffmpeg arguments.
 *
 * A failed capture stops the render without a later frame or an encode. The
 * finding names the host operation, and the frames captured before it stay
 * readable; without one the value is null.
 */
export async function renderChunkedSequence(
  plan: IAutoMovieSequenceRenderPlan,
  adapters: IAutoMovieSequenceRenderAdapters,
): Promise<IAutoMovieResult<IAutoMovieSequenceRenderResult, IAutoMovieVideoEncodingError, IAutoMovieSequenceRenderResult.ICapture | null>> {
  const capture: IAutoMovieSequenceRenderResult.ICapture = {
    frameCount: 0,
    times: [],
    frames: [],
    frameDir: plan.frameDir,
    inputPattern: plan.inputPattern,
    ffmpegArgs: plan.ffmpegArgs,
    plan,
  };
  for (const frame of plan.frames)
    try {
      const path: string = await adapters.captureFrame(frame, plan);
      capture.frames.push({ ...frame, path });
      capture.times.push(frame.timeSeconds);
      ++capture.frameCount;
    } catch (cause: unknown) {
      return {
        success: false,
        value: capture.frameCount === 0 ? null : capture,
        errors: [
          videoBackendFailure(
            "draw",
            "$input.adapters.captureFrame",
            cause,
            frame.timeSeconds,
          ),
        ],
      };
    }
  try {
    const output: string = await adapters.encode(
      plan.ffmpegArgs,
      plan.outputPath,
    );
    return { success: true, value: { ...capture, output } };
  } catch (cause: unknown) {
    return {
      success: false,
      value: capture,
      errors: [videoBackendFailure("encode", "$input.adapters.encode", cause)],
    };
  }
}
