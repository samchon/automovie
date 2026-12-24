import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieDeliveryFormat,
  IAutoMovieRenderSpec,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import { COLOR_NAMES } from "./COLOR_NAMES";
import { SOUND_PACKETS } from "./SOUND_PACKETS";
import { readDeliveryFormat } from "./readDeliveryFormat";

/** Codecs whose samples always have the narrow range, which no file states. */
const STATES_NO_RANGE: readonly string[] = ["prores", "dnxhd"];

/**
 * State what the file of an encoding plan must hold, for the comparison with
 * what FFprobe finds in it: the film's exact duration, and each stream with its
 * codec, raster, rate and colour or its sound format.
 *
 * FFprobe names an 8-bit pixel format of full range by another name in some
 * codecs, so the order leaves that one to the range it states.
 *
 * @param sounds The number of sound tracks the plan muxed, all in one format.
 */
export function orderDelivery(
  spec: IAutoMovieRenderSpec,
  {
    frameCount,
    frameRate,
  }: Pick<IAutoMovieVideoEncodingPlan, "frameCount" | "frameRate">,
  sounds: number,
): IAutoMovieAuditEncodedPresentationExpected {
  const { video, audio }: IAutoMovieDeliveryFormat = readDeliveryFormat(spec);
  const { color }: IAutoMovieDeliveryFormat.IVideo = video;
  const packet: number | undefined =
    audio === null ? undefined : SOUND_PACKETS[audio.codec];
  return {
    duration: {
      numerator: frameCount * frameRate.denominator,
      denominator: frameRate.numerator,
    },
    streams: [
      {
        kind: "video",
        codec: video.codec,
        width: spec.frameFormat.width,
        height: spec.frameFormat.height,
        frameRate,
        ...(color.fullRange && !/(?:9|1\d)(?:le|be)$/u.test(video.pixelFormat)
          ? {}
          : { pixelFormat: video.pixelFormat }),
        colour: {
          primaries: COLOR_NAMES.primaries[color.primaries]!,
          transfer: COLOR_NAMES.transfer[color.transfer]!,
          matrix: COLOR_NAMES.matrix[color.matrix]!,
          ...(STATES_NO_RANGE.includes(video.codec)
            ? {}
            : { range: color.fullRange ? "pc" : "tv" }),
        },
      },
      ...(audio === null
        ? []
        : Array.from({ length: sounds }, () => ({
            kind: "audio" as const,
            codec: audio.codec,
            sampleRate: audio.sampleRate,
            channels: audio.channels,
            ...(audio.layout === undefined ? {} : { layout: audio.layout }),
            ...(packet === undefined ? {} : { trailingSamples: packet - 1 }),
          }))),
    ],
  };
}
