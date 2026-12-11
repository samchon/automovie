import type {
  IAutoMovieRenderAdapters,
  IAutoMovieRenderResult,
  IAutoMovieRenderSpec,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { ffmpegArgs } from "../encoded-media/ffmpegArgs";
import { framePattern } from "../encoded-media/framePattern";
import { refuseVideoEncoding } from "./refuseVideoEncoding";

/**
 * Render a clip of `durationSeconds` into a video, deterministically: compute
 * the frame schedule, capture each frame through the host adapter at its
 * exact `t = i / fps`, then encode the sequence with the pinned ffmpeg args.
 *
 * The schedule and effect order are deterministic; pixel and encoder output
 * depend on the supplied host. The host also owns file and task cleanup when
 * capture or encoding fails.
 */
export async function renderVideoSpec(
  spec: IAutoMovieRenderSpec,
  durationSeconds: number,
  dir: string,
  outputPath: string,
  adapters: IAutoMovieRenderAdapters,
): Promise<IAutoMovieResult<IAutoMovieRenderResult, IAutoMovieVideoEncodingError, null>> {
  const fps: number = spec.frameFormat.fps;
  const count: number = fps > 0 && durationSeconds > 0
    ? Math.round(durationSeconds * fps)
    : 0;
  if (!(count > 0) || count > Number.MAX_SAFE_INTEGER)
    return refuseVideoEncoding(
      "clock", "$input.durationSeconds", { durationSeconds, fps, count },
      "A positive safe-integer frame count after rounding.",
      count > Number.MAX_SAFE_INTEGER
        ? "The encoded frame count must be a safe integer"
        :
      `renderVideo requires at least one frame; fps ${spec.frameFormat.fps} and duration ${durationSeconds} produced zero frames`,
      "Adjust the frame rate or clip duration.",
    );
  const times: number[] = Array.from(
    { length: count }, (_: unknown, index: number): number => index / fps,
  );

  const frames: string[] = [];
  for (let i: number = 0; i < times.length; ++i)
    frames.push(await adapters.captureFrame(times[i]!, i, dir));
  const inputPattern: string = `${dir}/${framePattern()}`;
  const args: string[] = ffmpegArgs(spec, inputPattern, outputPath);
  const output: string = await adapters.encode(args, outputPath);
  const value: IAutoMovieRenderResult = {
    output,
    frameCount: frames.length,
    times,
    frames: frames.map(
      (
        path: string,
        index: number,
      ): IAutoMovieRenderResult["frames"][number] => ({
        index,
        timeSeconds: times[index]!,
        path,
      }),
    ),
    frameDir: dir,
    inputPattern,
    ffmpegArgs: args,
  };
  return { success: true, value };
}
