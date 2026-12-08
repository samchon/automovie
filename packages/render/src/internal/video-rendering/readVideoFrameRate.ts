import type { IAutoMoviePlanVideoEncodingResult } from "@automovie/interface";

import { MAXIMUM_AVRATIONAL_TERM } from "./MAXIMUM_AVRATIONAL_TERM";
import { MAXIMUM_VIDEO_RATE_TERM } from "./MAXIMUM_VIDEO_RATE_TERM";
import { boundedRate } from "./boundedRate";

/** Return FFmpeg's exact rational presentation rate for a numeric frame rate. */
export function readVideoFrameRate(
  fps: number,
): IAutoMoviePlanVideoEncodingResult["frameRate"] {
  if (fps > Number(MAXIMUM_AVRATIONAL_TERM) + 3)
    throw new Error("A video's frame rate exceeds FFmpeg's range");
  const exponent: number = Math.max(0, Math.floor(Math.log2(fps)));
  const scale: number = 2 ** (61 - exponent);
  const numerator: bigint = BigInt(Math.floor(fps * scale + 0.5));
  const denominator: bigint = BigInt(scale);
  let rate: IAutoMoviePlanVideoEncodingResult["frameRate"] = boundedRate(
    numerator,
    denominator,
    MAXIMUM_VIDEO_RATE_TERM,
  );
  if (rate[0] === 0 || rate[1] === 0)
    rate = boundedRate(numerator, denominator, MAXIMUM_AVRATIONAL_TERM);
  if (rate[0] === 0 || rate[1] === 0)
    throw new Error(
      "A video's frame rate has no positive FFmpeg representation",
    );
  return rate;
}
