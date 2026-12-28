import type {
  IAutoMovieDeliveryFormat,
  IAutoMovieFilmFrameClock,
  IAutoMoviePlanVideoEncodingProps,
  IAutoMovieRenderSpec,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
  IAutoMovieVideoSoundTrack,
} from "@automovie/interface";

import { describeFrames } from "../capture-guides/describeFrames";
import { framePattern } from "../capture-guides/framePattern";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import type { IVideoArguments } from "../encoded-media/IVideoArguments";
import { chromaStep } from "../encoded-media/chromaStep";
import { findDeliveryFormatFault } from "../encoded-media/findDeliveryFormatFault";
import { readDeliveryFormat } from "../encoded-media/readDeliveryFormat";
import { writeVideoArguments } from "../encoded-media/writeVideoArguments";
import { refuseVideoEncoding } from "./refuseVideoEncoding";

/**
 * Admit a drawn video's exact clock, raster and format and plan the one FFmpeg
 * run that encodes its frames, with its sound tracks. A format without sound
 * leaves them out.
 *
 * The frame count is `durationSeconds × fps` and must be a whole number of at
 * least one that a double holds exactly, so the clock has no partial frame to
 * round. The plan holds the count and the rate alone. The raster must be
 * positive and a whole number of the pixel format's colour samples: even on
 * both sides for 4:2:0, in width for 4:2:2. The container, codec, encoder and
 * pixel format of the delivery format must go together. The encoder and the
 * following audit share the exact rational rate selected for the commissioned
 * numeric frame rate. The arguments come from `writeVideoArguments`, quiet
 * below warnings.
 *
 * Clock, raster, format and path refusals identify the authored input.
 *
 * @param frames Whether the frames are files in `frameDir` or raw top-down RGBA
 *   on standard input.
 */
export function planVideoEncoding(
  props: IAutoMoviePlanVideoEncodingProps,
  frames: "files" | "pipe" = "files",
): IAutoMovieResult<IAutoMovieVideoEncodingPlan, IAutoMovieVideoEncodingError, null> {
  const { fps, width, height }: IAutoMovieRenderSpec["frameFormat"] =
    props.spec.frameFormat;
  const clock: IAutoMovieFilmFrameClock = statelessFilmClock();
  const frameRate: IAutoMovieVideoEncodingPlan["frameRate"] | null = clock.rate(
    fps,
  ).value;
  const frameCount: number | null = frameRate && clock.frameCount(
    props.durationSeconds, frameRate, "exact",
  ).value;
  if (
    frameRate === null ||
    frameCount === null ||
    frameCount < 1
  )
    return refuseVideoEncoding(
      "clock", "$input.durationSeconds", { seconds: props.durationSeconds, fps, frameCount },
      "A positive clock containing a whole number of frames.",
      `A video of ${props.durationSeconds} s at ${fps} fps is not a whole number of frames`,
      "Set the duration to a whole output frame count divided by the frame rate.",
    );
  const format: IAutoMovieDeliveryFormat = readDeliveryFormat(props.spec);
  const fault: string | null = findDeliveryFormatFault(format);
  if (fault !== null)
    return refuseVideoEncoding(
      "delivery", "$input.spec.delivery", props.spec.delivery ?? format,
      "A container, codec, encoder and pixel format that go together.",
      `The delivery format "${format.name}" cannot be written: ${fault}`,
      "Change one of the two, or name a delivery format that ships.",
    );
  if (
    props.spec.delivery !== undefined &&
    !props.outputPath.toLowerCase().endsWith(`.${format.container}`)
  )
    return refuseVideoEncoding(
      "delivery", "$input.outputPath", props.outputPath,
      `A path ending in .${format.container}.`,
      `The delivery format "${format.name}" is a ${format.container} file, and FFmpeg chooses the container by the name "${props.outputPath}"`,
      "Name the output by its container.",
    );
  const [across, down]: readonly [number, number] = chromaStep(
    format.video.pixelFormat,
  );
  if (width <= 0 || height <= 0 || width % across !== 0 || height % down !== 0)
    return refuseVideoEncoding(
      "raster", "$input.spec.frameFormat", { width, height },
      `A positive raster, ${across} by ${down} pixels for each colour sample of ${format.video.pixelFormat}.`,
      `A video raster of ${width}x${height} is not positive and ${down === 2 ? "even on both sides" : across === 2 ? "even in width" : "whole"}`,
      "Choose another raster, or a pixel format of full colour resolution.",
    );
  const blank: number = props.audio.findIndex(
    ({ source }: IAutoMovieVideoSoundTrack): boolean => source.trim() === "",
  );
  if (blank !== -1)
    return refuseVideoEncoding(
      "audio", `$input.audio[${blank}].source`, props.audio[blank]!.source,
      "The path of a complete soundtrack.",
      "A video's soundtrack path is blank",
      "Supply the complete soundtrack path or leave the track out.",
    );

  const audio: readonly IAutoMovieVideoSoundTrack[] =
    format.audio === null ? [] : props.audio;
  const film: IVideoArguments["film"] = { frameCount, audio };
  return {
    success: true,
    value: {
      frameCount,
      frameRate,
      audio,
      args: [
        "-v",
        "warning",
        ...writeVideoArguments({
          spec: props.spec,
          frames:
            frames === "pipe"
              ? { type: "pipe" }
              : {
                  type: "files",
                  pattern: framePattern(
                    describeFrames({ folder: props.frameDir, count: frameCount }),
                  ),
                },
          film,
          outputPath: props.outputPath,
        }),
      ],
    },
  };
}
