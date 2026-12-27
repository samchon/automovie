import type { IAutoMovieCaptureTime } from "@automovie/interface";

/**
 * How many decimals a caption needs to write a plan's seconds.
 *
 * The frame rate sets the least: one digit more than separates two frames, so a
 * written second is off by at most a twentieth of a frame. Seconds closer than
 * that take more digits until every one in the plan reads differently.
 */
export function captureTimeDigits(
  times: readonly IAutoMovieCaptureTime[],
  fps: number,
): number {
  const seconds: number[] = [
    ...new Set(times.map((time: IAutoMovieCaptureTime): number => time.seconds)),
  ];
  let digits: number = 1;
  for (let scale: number = 1; scale < fps; scale *= 10) ++digits;
  while (
    digits < MAX_FIXED_DIGITS &&
    new Set(seconds.map((second: number): string => second.toFixed(digits)))
      .size < seconds.length
  )
    ++digits;
  return digits;
}

/** The most decimals `Number.prototype.toFixed` writes. */
const MAX_FIXED_DIGITS: number = 100;
