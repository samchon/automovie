import type { IAutoMovieMotionHumanTendHorse } from "@automovie/interface";

/**
 * Tasks whose hand closes on what it holds; the others lay the hand on a
 * surface.
 */
export function humanTendHorseDataGripped(task: IAutoMovieMotionHumanTendHorse.Task): boolean {
  return task === "lead" || task === "hoof";
}
