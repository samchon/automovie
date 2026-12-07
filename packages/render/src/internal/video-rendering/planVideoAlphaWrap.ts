import type { IAutoMoviePlanAlphaWrapProps } from "@automovie/interface";

import { guidePassFramePattern } from "../capture-guides/guidePassFramePattern";

/** Plan a lossless, silent QuickTime wrapper for transparent PNG frames. */
export function planVideoAlphaWrap(props: IAutoMoviePlanAlphaWrapProps): string[] {
  if (props.frameCount <= 0)
    throw new Error(
      `An alpha wrap needs a positive whole number of frames, not ${props.frameCount}`,
    );
  const pattern: string = guidePassFramePattern("beauty");
  return [
    "-y",
    "-v",
    "error",
    "-framerate",
    `${props.frameRate.numerator}/${props.frameRate.denominator}`,
    "-i",
    `${props.frameDir}/${pattern}`,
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
