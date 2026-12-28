import type {
  IAutoMovieDecodedFrame,
  IAutoMovieDecodedFrameAudit,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { statelessFilmClock } from "../compiler-services/statelessFilmClock";

/**
 * Check decoded frame intervals on the stream's native tick grid.
 *
 * Require a stream-zero time base no coarser than a frame and exactly
 * `expectedFrames` consecutive half-open intervals starting at zero. Frame `i`
 * is stamped with the tick nearest to its exact time and lasts its exact length
 * to under a tick, so a clock that holds the rate exactly admits only exact
 * frames. Report adjacent equal hashes as holds.
 */
export function auditDecodedFrames(
  text: string,
  expectedFrames: number,
  frameRate: number | IAutoMovieProductionFrameRate,
): IAutoMovieDecodedFrameAudit {
  const clock: IAutoMovieFilmFrameClock = statelessFilmClock();
  const rate: IAutoMovieProductionFrameRate | null =
    typeof frameRate === "number" ? clock.rate(frameRate).value : frameRate;
  if (expectedFrames < 1 || rate === null)
    throw new Error("A decoded audit requires a positive frame count and rate");
  const frames: IAutoMovieDecodedFrame[] = [];
  const repeatedImages: number[] = [];
  let timeBase: IAutoMovieDeliveryContentAudit.Ratio | undefined;
  for (const line of text.split(/\r?\n/u)) {
    const trimmed: string = line.trim();
    if (trimmed.length === 0) continue;
    if (trimmed.startsWith("#")) {
      const match: RegExpExecArray | null = /^#tb 0:\s*(\d+)\/(\d+)$/u.exec(
        trimmed,
      );
      if (match !== null) {
        if (timeBase !== undefined)
          throw new Error("Duplicate decoded time base");
        const ratio: IAutoMovieDeliveryContentAudit.Ratio = [
          Number(match[1]),
          Number(match[2]),
        ];
        if (
          !ratio.every((term: number): boolean => Number.isSafeInteger(term) && term > 0)
        )
          throw new Error("Invalid decoded time base");
        timeBase = ratio;
      }
      continue;
    }
    const fields: string[] = trimmed
      .split(",")
      .map((f: string): string => f.trim());
    if (
      fields.length !== 6 ||
      !fields.slice(0, 5).every((f: string): boolean => /^-?\d+$/u.test(f)) ||
      !/^[a-f\d]{32}$/iu.test(fields[5]!)
    )
      throw new Error("Malformed decoded video row");
    const stream: number = Number(fields[0]);
    const dts: number = Number(fields[1]);
    const pts: number = Number(fields[2]);
    const duration: number = Number(fields[3]);
    const bytes: number = Number(fields[4]);
    if (stream !== 0 || dts !== pts || pts < 0 || duration <= 0 || bytes <= 0)
      throw new Error("Invalid decoded video timing or raster extent");
    if (frames.length >= expectedFrames)
      throw new Error("Decoded video contains excess frames");
    const md5: string = fields[5]!.toLowerCase();
    if (frames.at(-1)?.md5 === md5) repeatedImages.push(frames.length);
    frames.push({ stream, pts, duration, md5 });
  }
  if (timeBase === undefined || frames.length !== expectedFrames)
    throw new Error(
      "Decoded video is missing its time base or commissioned frames",
    );
  // One tick and one frame in a common unit of time.
  const tick: bigint = BigInt(timeBase[0]) * BigInt(rate.numerator);
  const step: bigint = BigInt(timeBase[1]) * BigInt(rate.denominator);
  for (const [index, frame] of frames.entries())
    if (
      tick > step ||
      2n * distance(BigInt(frame.pts) * tick, BigInt(index) * step) > tick ||
      distance(BigInt(frame.duration) * tick, step) >= tick
    )
      throw new Error(
        `Decoded frame ${index} does not cover its exact presentation interval`,
      );
  const durationSeconds: number | null = clock.seconds(
    expectedFrames,
    rate,
  ).value;
  if (durationSeconds === null)
    throw new Error("Decoded video duration exceeds the output clock");
  return {
    frameCount: frames.length,
    durationSeconds,
    timeBase,
    frames,
    repeatedImages,
  };
}

function distance(a: bigint, b: bigint): bigint {
  return a > b ? a - b : b - a;
}
