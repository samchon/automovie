import type { IAutoMovieAuditEncodedPresentationExpected } from "@automovie/interface";

import type { IProbedEncodedStream } from "./IProbedEncodedStream";
import { readProbedRatio } from "./readProbedRatio";

/**
 * List every fact of one probed stream that differs from its order.
 *
 * Rates and durations are compared as ratios by whole cross products. A
 * duration that the stream's clock cannot hold exactly is right on the nearest
 * tick; one that it can hold must be exact. Sound may last longer by the
 * samples its order allows.
 *
 * @reference FFmpeg, ffprobe documentation: `avg_frame_rate`, `time_base`, `duration_ts`, `pix_fmt`, `channel_layout`.
 */
export function compareEncodedStream(
  path: string,
  order: IAutoMovieAuditEncodedPresentationExpected.IStream,
  stream: IProbedEncodedStream,
  duration: IAutoMovieAuditEncodedPresentationExpected.IDuration,
): IAutoMovieAuditEncodedPresentationExpected.IDifference[] {
  const found: IAutoMovieAuditEncodedPresentationExpected.IDifference[] = [];
  function same(
    field: string,
    expected: string | number,
    observed: string | number | undefined,
  ): void {
    if (String(expected) !== String(observed))
      found.push({ path: `${path}.${field}`, expected: String(expected), observed: String(observed) });
  }
  same("codec", order.codec, stream.codec_name);
  if (order.kind !== "video" && order.kind !== "audio") return found;

  if (order.kind === "video") {
    same("width", order.width, stream.width);
    same("height", order.height, stream.height);
    const rate: readonly [bigint, bigint] | null = readProbedRatio(
      stream.avg_frame_rate,
    );
    if (
      rate === null ||
      rate[0] * BigInt(order.frameRate.denominator) !==
        BigInt(order.frameRate.numerator) * rate[1]
    )
      same("frameRate", `${order.frameRate.numerator}/${order.frameRate.denominator}`, stream.avg_frame_rate);
    if (order.pixelFormat !== undefined)
      same("pixelFormat", order.pixelFormat, stream.pix_fmt);
    if (order.colour !== undefined) {
      same("colour.primaries", order.colour.primaries, stream.color_primaries);
      same("colour.transfer", order.colour.transfer, stream.color_transfer);
      same("colour.matrix", order.colour.matrix, stream.color_space);
      if (order.colour.range !== undefined)
        same("colour.range", order.colour.range, stream.color_range);
    }
  } else {
    same("sampleRate", order.sampleRate, stream.sample_rate);
    same("channels", order.channels, stream.channels);
    if (order.layout !== undefined)
      same("layout", order.layout, stream.channel_layout);
  }

  if (stream.start_time === undefined || Number(stream.start_time) !== 0)
    same("start", "0", stream.start_time ?? "unknown");
  const base: readonly [bigint, bigint] | null = readProbedRatio(
    stream.time_base,
  );
  const ticks: string = String(stream.duration_ts);
  if (base === null || !/^\d+$/u.test(ticks)) {
    found.push({
      path: `${path}.duration`,
      expected: `${duration.numerator}/${duration.denominator} s`,
      observed: `${ticks} ticks of ${stream.time_base} s`,
    });
    return found;
  }
  // Both sides in units of 1 / (duration.denominator * base[1]) seconds.
  const tick: bigint = base[0] * BigInt(duration.denominator);
  const excess: bigint =
    BigInt(ticks) * tick - BigInt(duration.numerator) * base[1];
  const nearest: boolean = 2n * (excess < 0n ? -excess : excess) <= tick;
  const trailing: boolean =
    order.kind === "audio" &&
    excess > 0n &&
    excess * BigInt(order.sampleRate) <=
      BigInt(order.trailingSamples ?? 0) * BigInt(duration.denominator) * base[1];
  if (!nearest && !trailing)
    found.push({
      path: `${path}.duration`,
      expected: describe(order, [BigInt(duration.numerator), BigInt(duration.denominator)]),
      observed: describe(order, [BigInt(ticks) * base[0], base[1]]),
    });
  return found;
}

/** A duration in seconds, with the frames or samples it holds. */
function describe(
  order: IAutoMovieAuditEncodedPresentationExpected.IPictures | IAutoMovieAuditEncodedPresentationExpected.ISound,
  [numerator, denominator]: readonly [bigint, bigint],
): string {
  const seconds: number = Number(numerator) / Number(denominator);
  const count: number =
    order.kind === "video"
      ? (seconds * order.frameRate.numerator) / order.frameRate.denominator
      : seconds * order.sampleRate;
  return `${seconds} s (${Number(count.toFixed(3))} ${order.kind === "video" ? "frames" : "samples"})`;
}
