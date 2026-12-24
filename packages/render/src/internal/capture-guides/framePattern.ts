import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { joinFrameFolder } from "./joinFrameFolder";

/**
 * The FFmpeg image-sequence pattern of a sequence, such as `f/frame_%03d.png`.
 *
 * FFmpeg reads `%` in the whole path as the start of a number, so each one of
 * the folder and the names is doubled. A sequence that starts past number 4
 * also needs `-start_number`, since FFmpeg looks for the first file at 0 to 4.
 *
 * @reference FFmpeg, `libavformat/utils.c` `av_get_frame_filename2` and `libavformat/img2dec.c` `find_image_range`. https://ffmpeg.org/ffmpeg-formats.html#image2-1
 */
export function framePattern(sequence: IAutoMovieRenderFrameSequence): string {
  const escape = (text: string): string => text.replaceAll("%", "%%");
  return joinFrameFolder(
    escape(sequence.folder),
    `${escape(sequence.prefix)}%0${sequence.digits}d${escape(sequence.suffix)}`,
  );
}
