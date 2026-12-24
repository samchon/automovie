import type {
  IAutoMoviePlanVideoEncodingProps,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import { planVideoEncoding } from "./planVideoEncoding";

/**
 * Plan the FFmpeg run of {@link planVideoEncoding} for raw top-down RGBA frames
 * streamed on standard input (`pipe:0`) in place of picture files.
 */
export function planVideoRawPipeEncoding(
  props: IAutoMoviePlanVideoEncodingProps,
): IAutoMovieResult<IAutoMovieVideoEncodingPlan, IAutoMovieVideoEncodingError, null> {
  return planVideoEncoding(props, "pipe");
}
