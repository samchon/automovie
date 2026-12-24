import type {
  IAutoMovieDeliveryFormat,
  IAutoMovieProductionFrameRate,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";
import { writeFrameRate } from "../encoded-timing/writeFrameRate";
import { COLOR_NAMES } from "./COLOR_NAMES";
import type { IVideoArguments } from "./IVideoArguments";
import { VIDEO_CONTAINERS } from "./VIDEO_CONTAINERS";
import { readDeliveryFormat } from "./readDeliveryFormat";
import { writeColorFilter } from "./writeColorFilter";

/**
 * Write the arguments of the FFmpeg run that encodes drawn frames in a delivery
 * format, one section after another: inputs, streams, picture, sound, container
 * and output. A caller states its inputs and format, and never edits the list.
 *
 * Input and output have the exact rate of the film clock, so 24000/1001 stays
 * what it is. The picture is brought to the raster and colour of the format,
 * and the stream is tagged with what its samples then are. Nothing tone maps:
 * the frames arrive as sRGB images and the renderer's curve made them.
 *
 * In MP4 and QuickTime the movie and the picture track tick once per numerator
 * of the rate, so a frame lasts its denominator in ticks and the movie clock
 * never rounds the runtime, and the index comes first, for playback while the
 * file loads. The sound is padded with silence and cut at the film's end.
 */
export function writeVideoArguments({
  spec,
  frames,
  film,
  outputPath,
}: IVideoArguments): string[] {
  const { fps, width, height }: IAutoMovieRenderSpec["frameFormat"] =
    spec.frameFormat;
  const exact: IAutoMovieProductionFrameRate | null =
    statelessFilm().clock.rate(fps).value;
  if (exact === null) throw new RangeError(`Invalid frame rate ${fps}`);
  const rate: string = writeFrameRate(exact);
  const { container, video, audio }: IAutoMovieDeliveryFormat =
    readDeliveryFormat(spec);
  const sound: { path: string; format: IAutoMovieDeliveryFormat.IAudio } | null =
    film === undefined || film.audio === null || audio === null
      ? null
      : { path: film.audio, format: audio };
  const ticks: boolean = VIDEO_CONTAINERS[container].ticks;

  const inputs: string[] = [
    ...(frames.type === "files"
      ? ["-framerate", rate, "-i", frames.pattern]
      : [
          ...["-f", "rawvideo", "-pix_fmt", "rgba"],
          ...["-video_size", `${width}x${height}`],
          ...["-framerate", rate, "-i", "pipe:0"],
        ]),
    ...(sound === null ? [] : ["-i", sound.path]),
  ];
  const streams: string[] =
    film === undefined
      ? []
      : ["-map", "0:v:0", ...(sound === null ? ["-an"] : ["-map", "1:a:0"])];
  const picture: string[] = [
    ...["-c:v", video.encoder, "-pix_fmt", video.pixelFormat],
    ...writeRate(video),
    ...(video.keyFrames === undefined ? [] : ["-g", `${video.keyFrames}`]),
    ...writeOptions(writeLight(video)),
    ...["-vf", writeColorFilter(spec.frameFormat, video.color)],
    ...["-color_primaries", COLOR_NAMES.primaries[video.color.primaries]!],
    ...["-color_trc", COLOR_NAMES.transfer[video.color.transfer]!],
    ...["-colorspace", COLOR_NAMES.matrix[video.color.matrix]!],
    ...["-color_range", video.color.fullRange ? "pc" : "tv"],
    ...(video.tag === undefined ? [] : ["-tag:v", video.tag]),
    ...["-r", rate],
    ...(film === undefined ? [] : ["-frames:v", `${film.frameCount}`]),
  ];
  const heard: string[] =
    sound === null
      ? []
      : [
          ...["-af", writeSoundFilter(sound.format)],
          ...["-c:a", sound.format.encoder],
          ...(sound.format.bitRate === undefined
            ? []
            : ["-b:a", `${sound.format.bitRate}`]),
          ...["-ar", `${sound.format.sampleRate}`],
          ...["-ac", `${sound.format.channels}`],
          ...(sound.format.layout === undefined
            ? []
            : ["-channel_layout", sound.format.layout]),
          ...writeOptions(sound.format.options ?? {}),
        ];
  const held: string[] = [
    ...(ticks ? ["-movflags", "+faststart"] : []),
    ...(ticks && film !== undefined
      ? [
          ...["-movie_timescale", `${exact.numerator}`],
          ...["-video_track_timescale", `${exact.numerator}`],
        ]
      : []),
    ...(film === undefined
      ? []
      : [
          "-t",
          String((film.frameCount * exact.denominator) / exact.numerator),
        ]),
  ];
  return [
    "-y",
    ...inputs,
    ...streams,
    ...picture,
    ...heard,
    ...held,
    outputPath,
  ];
}

function writeRate({ rate }: IAutoMovieDeliveryFormat.IVideo): string[] {
  if (rate === undefined) return [];
  if (rate.type === "quality") return ["-crf", `${rate.crf}`];
  return [
    ...["-b:v", `${rate.average}`],
    ...(rate.maximum === undefined
      ? []
      : [
          ...["-maxrate", `${rate.maximum}`],
          ...["-bufsize", `${rate.buffer ?? rate.maximum}`],
        ]),
  ];
}

function writeOptions(
  options: Readonly<Record<string, string | number>>,
): string[] {
  return Object.entries(options).flatMap(
    ([name, value]: [string, string | number]): string[] => [
      `-${name}`,
      `${value}`,
    ],
  );
}

/** The encoder's options, with the light levels among those of HEVC. */
function writeLight({
  options,
  light,
}: IAutoMovieDeliveryFormat.IVideo): Readonly<Record<string, string | number>> {
  if (light === undefined) return options ?? {};
  const given: string | number | undefined = options?.["x265-params"];
  return {
    ...options,
    "x265-params": `${given === undefined ? "" : `${given}:`}max-cll=${light.maximumContent},${light.maximumFrameAverage}`,
  };
}

/** Silence to the film's end, and dither where the samples become whole numbers. */
function writeSoundFilter({
  encoder,
}: IAutoMovieDeliveryFormat.IAudio): string {
  return encoder.startsWith("pcm_s")
    ? "apad,aresample=dither_method=triangular"
    : "apad";
}
