import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import { refuseVideoEncoding } from "./refuseVideoEncoding";

/** Return FFmpeg's exact rational presentation rate for a numeric frame rate. */
export function readVideoFrameRate(
  fps: number,
  path: string = "$input.fps",
): IAutoMovieResult<IAutoMovieProductionFrameRate, IAutoMovieVideoEncodingError, null> {
  const admitted: ReturnType<IAutoMovieFilmFrameClock["rate"]> =
    statelessFilmClock().rate(fps);
  if (admitted.success) return { success: true, value: admitted.value };
  return refuseVideoEncoding(
    "frame-rate",
    path,
    fps,
    "A positive rational rate supported by FFmpeg.",
    admitted.errors.map((error) => error.reason).join("\n"),
    "Choose a positive frame rate that FFmpeg can represent.",
  );
}
