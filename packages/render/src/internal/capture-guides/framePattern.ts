import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { joinFrameFolder } from "./joinFrameFolder";

/**
 * The printf-style image-sequence pattern of a sequence, such as
 * `f/frame_%03d.png`.
 *
 * Literal `%` characters in the folder and names are doubled so they are not
 * read as format specifiers. A sequence that starts past number 4 also needs
 * `-start_number` on the external encoder command.
 */
export function framePattern(sequence: IAutoMovieRenderFrameSequence): string {
  const escape = (text: string): string => text.replaceAll("%", "%%");
  return joinFrameFolder(
    escape(sequence.folder),
    `${escape(sequence.prefix)}%0${sequence.digits}d${escape(sequence.suffix)}`,
  );
}
