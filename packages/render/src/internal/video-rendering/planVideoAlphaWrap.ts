import type {
  IAutoMoviePlanAlphaWrapProps,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { describeFrames } from "../capture-guides/describeFrames";
import { framePattern } from "../capture-guides/framePattern";
import { refuseVideoEncoding } from "./refuseVideoEncoding";

/**
 * Plan a lossless, silent QuickTime wrapper for transparent PNG frames.
 *
 * @param frames Whether the frames are files in `frameDir` or PNG pictures one
 *   after another on standard input.
 */
export function planVideoAlphaWrap(
  props: IAutoMoviePlanAlphaWrapProps,
  frames: "files" | "pipe" = "files",
): IAutoMovieResult<string[], IAutoMovieVideoEncodingError, null> {
  if (props.frameCount <= 0 || !Number.isSafeInteger(props.frameCount))
    return refuseVideoEncoding(
      "clock", "$input.frameCount", props.frameCount,
      "A positive safe-integer frame count.",
      `An alpha wrap needs a positive whole number of frames, not ${props.frameCount}`,
      "Supply the actual number of captured frames.",
    );
  const [format, source]: readonly [readonly string[], string] = frames === "pipe"
    ? [["-f", "image2pipe", "-vcodec", "png"], "pipe:0"]
    : [
        [],
        framePattern(
          describeFrames({ folder: props.frameDir, count: props.frameCount }),
        ),
      ];
  const value: string[] = [
    "-y",
    "-v",
    "error",
    ...format,
    "-framerate",
    `${props.frameRate.numerator}/${props.frameRate.denominator}`,
    "-i",
    source,
    "-frames:v",
    String(props.frameCount),
    "-map",
    "0:v:0",
    "-c:v",
    "copy",
    "-an",
    "-map_metadata",
    "-1",
    "-fflags",
    "+bitexact",
    "-flags:v",
    "+bitexact",
    props.outputPath,
  ];
  return { success: true, value };
}
