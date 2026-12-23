import type { IAutoMoviePlanVideoFramesProps } from "@automovie/interface";

import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { videoStreamMap } from "../encoded-media/videoStreamMap";

/**
 * Plan the FFmpeg arguments that extract exactly the given frames of a video
 * file, the file's own pixels, as numbered PNG stills.
 *
 * One `select` expression names every index: a run of consecutive indices as
 * `between(n,first,last)` and a lone index as `eq(n,index)`, joined by `+`.
 * `-fps_mode passthrough` keeps each selected frame once with its own
 * timestamp instead of duplicating or dropping frames to a constant rate. The
 * k-th selected frame, counting from zero in ascending index order, is
 * written in 8-bit RGB as `s<k>.png` with `k` padded to the digits of the
 * last one, so the names sort in frame order. The plan returns each name.
 *
 * The caller may select an absolute stream index. Omitting it selects the
 * first video stream. Enable `presentation` to retain input PTS and emit
 * `showinfo` for the actual selected frames, in PNG order. An empty list or a
 * frame or stream index outside the nonnegative safe integers throws.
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
  const digits: number = String(sorted.length - 1).length;
  return {
    arguments: [
      "-hide_banner",
      "-nostats",
      "-y",
      ...(props.presentation === true ? ["-copyts"] : []),
      "-i",
      props.file,
      "-map",
      videoStreamMap(props.streamIndex),
      "-an",
      "-vf",
      `select='${terms.join("+")}'${props.presentation === true ? ",showinfo=checksum=0" : ""}`,
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgb24",
      "-start_number",
      "0",
      `${props.directory}/s%0${digits}d.png`,
    ],
    files: new Map(
      sorted.map((frame: number, index: number): [number, string] => [
        frame,
        `s${String(index).padStart(digits, "0")}.png`,
      ]),
    ),
  };
}
