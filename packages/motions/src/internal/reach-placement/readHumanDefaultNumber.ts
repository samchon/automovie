import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/**
 * A default's number; 0 for one that is no number.
 */
export function readHumanDefaultNumber(
  valued: IAutoMovieMotionHumanDefault.IValued,
): number {
  return typeof valued.value === "number" ? valued.value : 0;
}
