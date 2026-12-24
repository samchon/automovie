import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { framePath } from "./framePath";

/** The index of a path in a sequence, or null when it is none of its files. */
export function findFrame(
  sequence: IAutoMovieRenderFrameSequence,
  path: string,
): number | null {
  const end: number = path.length - sequence.suffix.length;
  const digits: string = path.slice(Math.max(end - sequence.digits, 0), end);
  const index: number = (Number(digits) - sequence.first) / sequence.step;
  // The name written for the index decides, so a sign, a space or a short
  // number that reads as one of its numbers is refused.
  return Number.isInteger(index) &&
    index >= 0 &&
    index < sequence.count &&
    framePath(sequence, index) === path
    ? index
    : null;
}
