import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/** A rate as ffmpeg reads it: `24`, or `24000/1001` when it is no whole number. */
export function writeFrameRate(rate: IAutoMovieProductionFrameRate): string {
  return rate.denominator === 1
    ? String(rate.numerator)
    : `${rate.numerator}/${rate.denominator}`;
}
