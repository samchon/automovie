import type { IAutoMovieMotionHumanOperateInsert } from "@automovie/interface";

/**
 * The distance the working point travels in the stroke, metres: in, and out
 * again when withdrawn.
 * Parameter mechanism: The insertion, its depth resolved (`operateInsertRoute`).
 * Returns: Metres.
 */
export function travel(
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
): number {
  return mechanism.depth! * (mechanism.withdraw === true ? 2 : 1);
}
