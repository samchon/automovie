import type { IAutoMoviePlanAlphaWrapProps } from "@automovie/interface";

/**
 * Plan a lossless, silent QuickTime wrapper for straight-alpha PNG frames
 * streamed directly over standard input (`image2pipe` on `pipe:0`).
 */
export function planVideoAlphaPipeWrap(
  props: Omit<IAutoMoviePlanAlphaWrapProps, "frameDir">,
): string[] {
  if (props.frameCount <= 0)
    throw new Error(
      `An alpha wrap needs a positive whole number of frames, not ${props.frameCount}`,
    );
  return [
    "-y",
    "-v",
    "error",
    "-f",
    "image2pipe",
    "-vcodec",
    "png",
    "-framerate",
    `${props.frameRate.numerator}/${props.frameRate.denominator}`,
    "-i",
    "pipe:0",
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
}
