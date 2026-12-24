import type { IAutoMoviePlanVideoFramesProps } from "@automovie/interface";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { describeFrames } from "../capture-guides/describeFrames";
import { framePath } from "../capture-guides/framePath";
import { framePattern } from "../capture-guides/framePattern";
import { videoStreamMap } from "../encoded-media/videoStreamMap";
import { FILTER_TEXT_LIMIT } from "./FILTER_TEXT_LIMIT";

/**
 * Plan the FFmpeg arguments that extract exactly the given frames of a video
 * file, the file's own pixels, as numbered PNG stills.
 *
 * One `select` expression names every index: a run of consecutive indices as
 * `between(n,first,last)` and a lone index as `eq(n,index)`, joined by `+`.
 * `-fps_mode passthrough` keeps each selected frame once with its own
 * timestamp instead of duplicating or dropping frames to a constant rate. The
 * k-th selected frame, counting from zero in ascending index order, is
 * written as `s<k>.png` with `k` padded to the digits of the last one, so the
 * names sort in frame order. The plan returns each name.
 *
 * No pixel format is stated, so FFmpeg takes the PNG format that loses least of
 * the stream's own: 8 bits a sample for a stream of 8, 16 for a deeper one. It
 * writes the stream's PQ or HLG meaning into the file's `cICP` chunk.
 *
 * With `filterFile`, a filter too long for a command line is returned as
 * `script`, for the caller to write at that path before the run.
 *
 * The caller may select an absolute stream index. Omitting it selects the
 * first video stream. With `clock` the input PTS are kept, and a second output
 * lists the same frames in PNG order as `framecrc`. Its time base is the
 * stream's own, because the default is one tick per frame of the average rate
 * and rounds. An empty list or a frame or stream index outside the nonnegative
 * safe integers throws.
 *
 * @reference FFmpeg documentation: `-enc_time_base`, and the `framecrc` muxer.
 *
 * ```ts
 * planVideoFrames({
 *   file: "delivery.mp4",
 *   frames: [57, 58, 59, 90],
 *   directory: "out",
 * });
 * // arguments: [..., "-vf", "select='between(n,57,59)+eq(n,90)'", "-fps_mode", "passthrough", ...]
 * // files: 57 => "s0.png", 58 => "s1.png", 59 => "s2.png", 90 => "s3.png"
 * ```
 */
export function planCaptureVideoFrames(
  props: IAutoMoviePlanVideoFramesProps,
): AutoMovieRenderCapture.IVideoFramesPlan {
  if (props.frames.length === 0)
    throw new Error("A video extraction needs at least one frame");
  for (const frame of props.frames)
    if (frame < 0)
      throw new Error(
        `Video frame ${frame} is not a whole number of zero or more`,
      );

  // Runs of consecutive indices, in ascending order.
  const sorted: number[] = [...new Set(props.frames)].sort(
    (a: number, b: number): number => a - b,
  );
  const terms: string[] = [];
  for (let start: number = 0; start < sorted.length; ) {
    let end: number = start;
    while (end + 1 < sorted.length && sorted[end + 1] === sorted[end]! + 1)
      end++;
    terms.push(
      start === end
        ? `eq(n,${sorted[start]})`
        : `between(n,${sorted[start]},${sorted[end]})`,
    );
    start = end + 1;
  }
  const filter: string = `select='${terms.join("+")}'`;
  const { filterFile, clock }: IAutoMoviePlanVideoFramesProps = props;
  const script: AutoMovieRenderCapture.IVideoFramesPlan["script"] =
    filterFile !== undefined && filter.length > FILTER_TEXT_LIMIT
      ? { path: filterFile.path, text: filter }
      : undefined;
  const stills: IAutoMovieRenderFrameSequence = describeFrames({
    prefix: "s",
    count: sorted.length,
  });
  // Both outputs select the same frames of the one decoded stream.
  const selection: readonly string[] = [
    "-map",
    videoStreamMap(props.streamIndex),
    "-an",
    ...(script === undefined
      ? ["-vf", filter]
      : [
          (filterFile?.major ?? 6) < 7 ? "-filter_script:v" : "-/filter:v",
          script.path,
        ]),
    "-fps_mode",
    "passthrough",
  ];
  return {
    arguments: [
      "-hide_banner",
      "-nostats",
      "-y",
      ...(clock === undefined ? [] : ["-copyts"]),
      "-i",
      props.file,
      ...selection,
      "-start_number",
      "0",
      framePattern({ ...stills, folder: props.directory }),
      ...(clock === undefined
        ? []
        : [
            ...selection,
            "-enc_time_base",
            (clock.major ?? 6) < 7 ? "-1" : "demux",
            "-f",
            "framecrc",
            clock.path,
          ]),
    ],
    ...(script === undefined ? {} : { script }),
    files: new Map(
      sorted.map((frame: number, index: number): [number, string] => [
        frame,
        framePath(stills, index),
      ]),
    ),
  };
}
