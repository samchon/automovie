import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { joinFrameFolder } from "./joinFrameFolder";

/** The path of file `index` of a sequence, counted from zero. */
export function framePath(
  sequence: IAutoMovieRenderFrameSequence,
  index: number,
): string {
  if (!Number.isInteger(index) || index < 0 || index >= sequence.count)
    throw new Error(
      `A sequence of ${sequence.count} files has no file ${index}`,
    );
  const number: string = String(sequence.first + index * sequence.step);
  return joinFrameFolder(
    sequence.folder,
    `${sequence.prefix}${number.padStart(sequence.digits, "0")}${sequence.suffix}`,
  );
}
